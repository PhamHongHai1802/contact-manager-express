const mongoose = require('mongoose');
const Contact = require('../models/Contact');
const Group = require('../models/Group');

const SORT_FIELDS = new Set(['fullName', 'phone', 'email', 'company', 'createdAt', 'updatedAt']);

function buildSearchFilter(q) {
  if (!q || typeof q !== 'string' || !q.trim()) return null;
  const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  return {
    $or: [
      { fullName: rx },
      { email: rx },
      { phone: rx },
      { company: rx },
      { 'address.detail': rx },
      { 'address.city': rx },
    ],
  };
}

async function list(req, res) {
  try {
    const filter = { owner: req.userId };
    const search = buildSearchFilter(req.query.q);
    if (search) Object.assign(filter, search);

    if (req.query.group) {
      if (!mongoose.Types.ObjectId.isValid(req.query.group)) {
        return res.status(400).json({ message: 'group không hợp lệ.' });
      }
      filter.group = req.query.group;
    }
    if (req.query.company) {
      filter.company = new RegExp(String(req.query.company).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }
    if (req.query.city) {
      filter['address.city'] = new RegExp(String(req.query.city).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }
    if (req.query.isFavorite === 'true' || req.query.isFavorite === '1') {
      filter.isFavorite = true;
    }

    const sortBy = SORT_FIELDS.has(req.query.sortBy) ? req.query.sortBy : 'fullName';
    const order = req.query.order === 'desc' ? -1 : 1;
    const sort = { [sortBy]: order };

    const contacts = await Contact.find(filter).sort(sort).populate('group', 'name');
    res.json(contacts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function getOne(req, res) {
  try {
    const c = await Contact.findOne({ _id: req.params.id, owner: req.userId }).populate('group', 'name');
    if (!c) return res.status(404).json({ message: 'Không tìm thấy liên hệ.' });
    res.json(c);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function create(req, res) {
  try {
    const { fullName, phone, email, address, company, group, isFavorite } = req.body;
    if (!fullName || !phone || !group) {
      return res.status(400).json({ message: 'Thiếu fullName, phone hoặc group.' });
    }
    const g = await Group.findOne({ _id: group, owner: req.userId });
    if (!g) return res.status(404).json({ message: 'Nhóm không tồn tại hoặc không thuộc bạn.' });
    const c = await Contact.create({
      fullName: fullName.trim(),
      phone: String(phone).trim(),
      email: email != null ? String(email).trim() : '',
      address: {
        detail: address?.detail != null ? String(address.detail) : '',
        city: address?.city != null ? String(address.city) : '',
      },
      company: company != null ? String(company).trim() : '',
      group,
      owner: req.userId,
      isFavorite: Boolean(isFavorite),
    });
    const out = await Contact.findById(c._id).populate('group', 'name');
    res.status(201).json(out);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function update(req, res) {
  try {
    const c = await Contact.findOne({ _id: req.params.id, owner: req.userId });
    if (!c) return res.status(404).json({ message: 'Không tìm thấy liên hệ.' });

    const { fullName, phone, email, address, company, group, isFavorite } = req.body;
    if (fullName != null) c.fullName = String(fullName).trim();
    if (phone != null) c.phone = String(phone).trim();
    if (email != null) c.email = String(email).trim();
    if (address != null) {
      if (address.detail != null) c.address.detail = String(address.detail);
      if (address.city != null) c.address.city = String(address.city);
    }
    if (company != null) c.company = String(company).trim();
    if (group != null) {
      const g = await Group.findOne({ _id: group, owner: req.userId });
      if (!g) return res.status(404).json({ message: 'Nhóm không tồn tại hoặc không thuộc bạn.' });
      c.group = group;
    }
    if (isFavorite != null) c.isFavorite = Boolean(isFavorite);

    await c.save();
    const out = await Contact.findById(c._id).populate('group', 'name');
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function remove(req, res) {
  try {
    const c = await Contact.findOneAndDelete({ _id: req.params.id, owner: req.userId });
    if (!c) return res.status(404).json({ message: 'Không tìm thấy liên hệ.' });
    res.json({ message: 'Đã xóa liên hệ.', id: c._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { list, getOne, create, update, remove, buildSearchFilter };
