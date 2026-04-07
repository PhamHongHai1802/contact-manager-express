const Group = require('../models/Group');

async function list(req, res) {
  try {
    const groups = await Group.find({ owner: req.userId }).sort({ name: 1 });
    res.json(groups);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function getOne(req, res) {
  try {
    const g = await Group.findOne({ _id: req.params.id, owner: req.userId });
    if (!g) return res.status(404).json({ message: 'Không tìm thấy nhóm.' });
    res.json(g);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function create(req, res) {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: 'Thiếu name.' });
    const g = await Group.create({ name: name.trim(), owner: req.userId });
    res.status(201).json(g);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function update(req, res) {
  try {
    const { name } = req.body;
    const g = await Group.findOne({ _id: req.params.id, owner: req.userId });
    if (!g) return res.status(404).json({ message: 'Không tìm thấy nhóm.' });
    if (name) g.name = name.trim();
    await g.save();
    res.json(g);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function remove(req, res) {
  try {
    const g = await Group.findOneAndDelete({ _id: req.params.id, owner: req.userId });
    if (!g) return res.status(404).json({ message: 'Không tìm thấy nhóm.' });
    res.json({ message: 'Đã xóa nhóm.', id: g._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { list, getOne, create, update, remove };
