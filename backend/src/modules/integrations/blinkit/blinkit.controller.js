import asyncHandler from '../../../utils/asyncHandler.js';
import BlinkitReport, { BlinkitUpload } from '../../../models/BlinkitReport.js';
import XLSX from 'xlsx';
import crypto from 'crypto';

const META_KEYS = new Set(['page', 'limit', 'uploadBatchId', 'sheetName', 'column', 'q', 'groupByCol', 'sumCol']);

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseFilterValue(raw) {
  if (raw === undefined || raw === null) return [];
  const str = String(raw).trim();
  if (!str) return [];
  return str.split('||').map((v) => v.trim()).filter(Boolean);
}

function dataFieldExpr(column) {
  const col = String(column);
  return {
    $let: {
      vars: {
        pair: {
          $first: {
            $filter: {
              input: { $objectToArray: { $ifNull: ['$data', {}] } },
              as: 'p',
              cond: { $eq: [{ $toLower: '$$p.k' }, col.toLowerCase()] },
            },
          },
        },
      },
      in: '$$pair.v',
    },
  };
}

function stringifyExpr(expr) {
  return {
    $trim: {
      input: {
        $convert: { input: expr, to: 'string', onError: '', onNull: '' },
      },
    },
  };
}

function buildMatchStage({ uploadBatchId, sheetName, filters = {} }) {
  const match = {};
  if (uploadBatchId) match.uploadBatchId = uploadBatchId;
  if (sheetName) match.sheetName = sheetName;

  const exprFilters = [];
  Object.entries(filters).forEach(([key, raw]) => {
    if (META_KEYS.has(key)) return;
    const values = parseFilterValue(raw);
    if (!values.length) return;
    const fieldStr = stringifyExpr(dataFieldExpr(key));
    if (values.length === 1) {
      exprFilters.push({ $regexMatch: { input: fieldStr, regex: escapeRegex(values[0]), options: 'i' } });
    } else {
      exprFilters.push({
        $in: [ { $toLower: fieldStr }, values.map((v) => v.toLowerCase()) ],
      });
    }
  });

  if (exprFilters.length === 1) match.$expr = exprFilters[0];
  else if (exprFilters.length > 1) match.$expr = { $and: exprFilters };
  return match;
}

async function distinctForColumn({ matchStage, column, q = '', limit = 400 }) {
  const pipeline = [
    { $match: matchStage },
    { $project: { v: stringifyExpr(dataFieldExpr(column)) } },
    { $match: { v: { $nin: ['', '-', 'null', 'undefined', 'NaN'] } } },
    { $group: { _id: '$v', count: { $sum: 1 } } },
  ];
  if (q) {
    pipeline.push({ $match: { _id: { $regex: escapeRegex(q), $options: 'i' } } });
  }
  pipeline.push(
    { $sort: { count: -1, _id: 1 } },
    {
      $facet: {
        items: [
          { $limit: Number(limit) || 400 },
          { $project: { _id: 0, value: '$_id', count: 1 } },
        ],
        meta: [{ $group: { _id: null, uniqueCount: { $sum: 1 }, rowCount: { $sum: '$count' } } }],
      },
    },
  );

  const [agg] = await BlinkitReport.aggregate(pipeline).allowDiskUse(true);
  const meta = agg?.meta?.[0] || { uniqueCount: 0, rowCount: 0 };
  return {
    items: agg?.items || [],
    uniqueCount: meta.uniqueCount || 0,
    rowCount: meta.rowCount || 0,
  };
}

function pickColumn(columns, patterns) {
  return columns.find((c) => patterns.test(c)) || '';
}

export const uploadExcel = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

  try {
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true });
    const uploadBatchId = crypto.randomBytes(8).toString('hex');
    
    let allRecords = [];
    let sheetsMetadata = [];
    let totalRowsImported = 0;

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });

      if (!rows || rows.length === 0) continue;

      let headerRowIndex = 0;
      let bestScore = -1;
      for (let i = 0; i < Math.min(20, rows.length); i++) {
        const row = rows[i] || [];
        let score = 0;
        row.forEach(cell => {
          const str = String(cell || '').trim();
          if (str === '' || str.includes('__EMPTY')) return;
          score += 1;
          if (/particular|amount|sku|date|status|order|qty|charge|reversal|net|invoice|customer/i.test(str)) score += 5;
        });
        if (score > bestScore) { bestScore = score; headerRowIndex = i; }
      }

      const rawHeaders = rows[headerRowIndex] || [];
      const processedColumns = [];
      
      rawHeaders.forEach((h, index) => {
        // 👇 FIX: Clean up the column name (remove newlines, trim spaces) 👇
        let name = String(h || '').replace(/[\n\r]+/g, ' ').trim();
        if (!name || name.includes('__EMPTY')) name = `Column ${index + 1}`;

        let hasData = false;
        for (let r = headerRowIndex + 1; r < rows.length; r++) {
          const cellValue = rows[r][index];
          if (cellValue !== null && cellValue !== undefined && String(cellValue).trim() !== '') {
            hasData = true; break;
          }
        }
        if (!name.includes('Column ') || hasData) processedColumns.push({ name, index });
      });

      const seenNames = new Set();
      const uniqueColumns = processedColumns.map(col => {
        let finalName = col.name;
        if (seenNames.has(finalName)) {
          let counter = 1;
          while (seenNames.has(`${finalName} (${counter})`)) counter++;
          finalName = `${finalName} (${counter})`;
        }
        seenNames.add(finalName);
        return { ...col, name: finalName };
      });

      const dataRows = rows.slice(headerRowIndex + 1);
      const jsonData = dataRows.map(row => {
        const obj = {};
        let hasData = false;
        uniqueColumns.forEach(col => {
          const val = row[col.index];
          const cleanVal = (val === '-' || val === '') ? null : val;
          obj[col.name] = cleanVal;
          if (cleanVal !== null) hasData = true;
        });
        return hasData ? obj : null;
      }).filter(Boolean);

      if (jsonData.length === 0) continue;

      const records = jsonData.map(row => ({
        uploadBatchId, fileName: req.file.originalname, sheetName, data: row,
      }));
      allRecords.push(...records);
      totalRowsImported += records.length;

      sheetsMetadata.push({
        sheetName,
        columns: uniqueColumns.map(c => c.name),
        rowCount: records.length
      });
    }

    if (allRecords.length === 0) return res.status(400).json({ success: false, message: 'No valid data found in any tab' });

    await BlinkitReport.insertMany(allRecords);
    await BlinkitUpload.create({ uploadBatchId, fileName: req.file.originalname, totalRows: totalRowsImported, sheets: sheetsMetadata });

    res.json({ success: true, message: `Imported ${totalRowsImported} rows across ${sheetsMetadata.length} tabs`, uploadBatchId, sheets: sheetsMetadata });
  } catch (error) {
    console.error('Excel Parse Error:', error);
    res.status(500).json({ success: false, message: 'Failed to parse Excel file' });
  }
});

// 👇 ALL FETCH APIS NOW FILTER BY sheetName TOO 👇

export const getReports = asyncHandler(async (req, res) => {
  const { page = 1, limit = 30, uploadBatchId, sheetName, ...filters } = req.query;
  const query = buildMatchStage({ uploadBatchId, sheetName, filters });
  const skip = (Number(page) - 1) * Number(limit);

  const [items, total] = await Promise.all([
    BlinkitReport.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    BlinkitReport.countDocuments(query)
  ]);

  res.json({
    success: true,
    data: { items, pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / limit) } }
  });
});

export const getGroupedSummary = asyncHandler(async (req, res) => {
  const { groupByCol, sumCol, uploadBatchId, sheetName, ...filters } = req.query; 
  if (!groupByCol) return res.status(400).json({ success: false, message: 'Group by column is required' });

  const matchStage = buildMatchStage({ uploadBatchId, sheetName, filters });
  const groupValue = stringifyExpr(dataFieldExpr(groupByCol));

  const summary = await BlinkitReport.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: { $cond: [{ $in: [groupValue, ['', 'null', 'undefined']] }, 'N/A', groupValue] },
        totalRows: { $sum: 1 },
        totalQuantity: sumCol 
          ? { $sum: { $convert: { input: dataFieldExpr(sumCol), to: "double", onError: 0, onNull: 0 } } }
          : { $sum: 0 }
      }
    },
    { $sort: { totalRows: -1, totalQuantity: -1 } }
  ]).allowDiskUse(true);

  const result = summary.map(item => ({ 
    group: String(item._id), 
    totalRows: item.totalRows, 
    totalQuantity: item.totalQuantity 
  }));
  
  res.json({ success: true, data: result });
});

export const exportFilteredExcel = asyncHandler(async (req, res) => {
  const { uploadBatchId, sheetName, ...filters } = req.query;
  const query = buildMatchStage({ uploadBatchId, sheetName, filters });

  const records = await BlinkitReport.find(query).lean();
  if (records.length === 0) return res.status(404).json({ success: false, message: 'No data to export' });

  const flattenedData = records.map(r => r.data);
  const worksheet = XLSX.utils.json_to_sheet(flattenedData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Filtered Data");

  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', `attachment; filename="${sheetName}_Export.xlsx"`);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buffer);
});

export const getUploads = asyncHandler(async (req, res) => {
  const uploads = await BlinkitUpload.find().sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, data: uploads });
});

export const deleteUpload = asyncHandler(async (req, res) => {
  const { uploadBatchId } = req.params;
  if (!uploadBatchId) return res.status(400).json({ success: false, message: 'Upload id is required' });

  const upload = await BlinkitUpload.findOne({ uploadBatchId });
  if (!upload) return res.status(404).json({ success: false, message: 'File not found' });

  const reportResult = await BlinkitReport.deleteMany({ uploadBatchId });
  await BlinkitUpload.deleteOne({ uploadBatchId });

  res.json({
    success: true,
    message: `Deleted ${upload.fileName}`,
    data: {
      uploadBatchId,
      fileName: upload.fileName,
      rowsDeleted: reportResult.deletedCount || 0,
    },
  });
});


export const getDistinctValues = asyncHandler(async (req, res) => {
  const { uploadBatchId, sheetName, column, q = '', limit = 400, ...filters } = req.query;
  if (!uploadBatchId || !sheetName || !column) {
    return res.json({ success: true, data: [], uniqueCount: 0, rowCount: 0, column: column || '' });
  }

  const { [column]: _ignoreCurrent, ...otherFilters } = filters;
  const matchStage = buildMatchStage({ uploadBatchId, sheetName, filters: otherFilters });
  const result = await distinctForColumn({ matchStage, column, q, limit });

  res.json({
    success: true,
    column,
    data: result.items,
    uniqueCount: result.uniqueCount,
    rowCount: result.rowCount,
  });
});

export const getFacets = asyncHandler(async (req, res) => {
  const { uploadBatchId, sheetName, ...filters } = req.query;
  if (!uploadBatchId || !sheetName) return res.json({ success: true, data: [] });

  const upload = await BlinkitUpload.findOne({ uploadBatchId }).lean();
  const sheet = upload?.sheets?.find((s) => s.sheetName === sheetName);
  const columns = sheet?.columns || [];

  const stateCol = pickColumn(columns, /supply\s*state|^state$|destination\s*state|customer\s*state/i);
  const productCol = pickColumn(columns, /product\s*name|item\s*name|^sku$|sku\s*name|^product$|item\s*desc|particular/i);
  const typeCol = pickColumn(columns, /order\s*type|transaction\s*type|^type$/i);

  const wanted = [...new Set([stateCol, productCol, typeCol].filter(Boolean))];
  const skip = /date|amount|qty|quantity|price|invoice id|order id|^s\.?no|sr\.?no|total|gst|tax|charge|hsn|pincode|phone|email|awb/i;
  for (const col of columns) {
    if (wanted.length >= 3) break;
    if (wanted.includes(col) || skip.test(col)) continue;
    wanted.push(col);
  }
  const matchStage = buildMatchStage({ uploadBatchId, sheetName, filters });

  const facets = [];
  for (const column of wanted) {
    const result = await distinctForColumn({ matchStage, column, limit: 80 });
    facets.push({
      column,
      uniqueCount: result.uniqueCount,
      rowCount: result.rowCount,
      values: result.items,
      kind: column === stateCol ? 'state' : column === productCol ? 'product' : 'type',
    });
  }

  res.json({ success: true, data: facets });
});















