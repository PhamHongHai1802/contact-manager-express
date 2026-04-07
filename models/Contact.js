const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, default: '' },
    address: {
      detail: { type: String, default: '' },
      city: { type: String, default: '', index: true },
    },
    company: { type: String, default: '', trim: true },
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    isFavorite: { type: Boolean, default: false },
  },
  { timestamps: true }
);

contactSchema.index({ owner: 1, fullName: 1 });

module.exports = mongoose.model('Contact', contactSchema);
