import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  sku: { type: String, required: true },
  unitSymbol: { type: String },
  qty: { type: Number, required: true, min: 0.001 },
  unitPricePaise: { type: Number, required: true, min: 0,
                    validate: { validator: Number.isInteger, message: 'must be integer paise' } },
  taxRate: { type: Number, required: true, min: 0, max: 28 },
  lineSubtotalPaise: { type: Number, required: true, min: 0,
                       validate: { validator: Number.isInteger, message: 'must be integer paise' } },
  lineTaxPaise: { type: Number, required: true, min: 0,
                  validate: { validator: Number.isInteger, message: 'must be integer paise' } },
  lineTotalPaise: { type: Number, required: true, min: 0,
                    validate: { validator: Number.isInteger, message: 'must be integer paise' } },
}, { _id: false });

const salesOrderSchema = new mongoose.Schema({
  orderNo: { type: String, required: true, unique: true, trim: true },
  sourceOrderId: { type: String, default: null, index: true }, 
  partyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Party', required: true },
  godownId: { type: mongoose.Schema.Types.ObjectId, ref: 'Godown', required: true },
  channel: { type: String, enum: ['wholesale', 'online'], default: 'wholesale' },
  items: { type: [itemSchema], required: true },
  subTotalPaise: { type: Number, required: true, min: 0 },
  taxPaise: { type: Number, required: true, min: 0 },
  grandTotalPaise: { type: Number, required: true, min: 0 },
  status: { 
    type: String, 
    enum: ['draft', 'confirmed', 'packed', 'dispatched', 'delivered', 'cancelled'], 
    default: 'draft' 
  },
  packingMeta: { packedBy: mongoose.Schema.Types.ObjectId, packedAt: Date },
   dispatchMeta: { 
    dispatchedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, 
    dispatchedAt: { type: Date }, 
    courier: { 
      provider: { type: String, default: 'shiprocket' }, 
      awb: { type: String, default: null }, 
      trackingUrl: { type: String, default: null },
      shipmentId: { type: String, default: null }
    } 
  },
  notes: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  confirmedAt: { type: Date, default: null },
  cancelledAt: { type: Date, default: null },
}, { timestamps: true, strict: true, versionKey: false });

salesOrderSchema.index({ partyId: 1, status: 1 });
salesOrderSchema.index({ status: 1, createdAt: -1 });
salesOrderSchema.index({ orderNo: 1 }, { unique: true });

const SalesOrder = mongoose.model('SalesOrder', salesOrderSchema);
export default SalesOrder;