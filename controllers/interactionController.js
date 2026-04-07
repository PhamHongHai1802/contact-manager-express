const Interaction = require('../models/Interaction');
const Contact = require('../models/Contact');

async function list(req, res) {
  try {
    const filter = { user: req.userId };
    if (req.query.contact) filter.contact = req.query.contact;
    const items = await Interaction.find(filter).sort({ createdAt: -1 }).populate('contact', 'fullName phone');
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function getOne(req, res) {
  try {
    const item = await Interaction.findOne({ _id: req.params.id, user: req.userId });
    if (!item) return res.status(404).json({ message: 'Không tìm thấy.' });
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function create(req, res) {
  try {
    const { contact, type } = req.body;
    if (!contact) return res.status(400).json({ message: 'Thiếu contact.' });
    const c = await Contact.findOne({ _id: contact, owner: req.userId });
    if (!c) return res.status(404).json({ message: 'Liên hệ không tồn tại hoặc không thuộc bạn.' });
    const item = await Interaction.create({
      contact,
      user: req.userId,
      type: type || 'other',
    });
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function update(req, res) {
  try {
    const { type } = req.body;
    const item = await Interaction.findOne({ _id: req.params.id, user: req.userId });
    if (!item) return res.status(404).json({ message: 'Không tìm thấy.' });
    if (type) item.type = type;
    await item.save();
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function remove(req, res) {
  try {
    const item = await Interaction.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!item) return res.status(404).json({ message: 'Không tìm thấy.' });
    res.json({ message: 'Đã xóa.', id: item._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { list, getOne, create, update, remove };
