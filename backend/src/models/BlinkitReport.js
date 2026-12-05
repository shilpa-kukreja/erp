import mongoose from 'mongoose';

const blinkitReportSchema = new mongoose.Schema({
  uploadBatchId: { type: String, required: true },
  fileName: { type: String, required: true },
  sheetName: { type: String, required: true }, // 👈 NEW
  data: { type: mongoose.Schema.Types.Mixed, required: true },
}, { timestamps: true, strict: false });

blinkitReportSchema.index({ uploadBatchId: 1, sheetName: 1 });

export default mongoose.model('BlinkitReport', blinkitReportSchema);

// 👇 Update Upload Model to store an array of sheets 👇
const blinkitUploadSchema = new mongoose.Schema({
  uploadBatchId: { type: String, required: true, unique: true },
  fileName: { type: String, required: true },
  totalRows: { type: Number, required: true },
  sheets: [{
    sheetName: { type: String, required: true },
    columns: { type: [String], required: true },
    rowCount: { type: Number, required: true },
  }],
}, { timestamps: true });

export const BlinkitUpload = mongoose.model('BlinkitUpload', blinkitUploadSchema);