const mongoose = require('mongoose');
const Contact = require('../models/Contact');
const Group = require('../models/Group');
const Interaction = require('../models/Interaction');

function ownerMatch(userId) {
  return { $match: { owner: new mongoose.Types.ObjectId(userId) } };
}

/** 1. Lấy tất cả liên hệ của user A (chỉ user đang đăng nhập hoặc trùng :userId) */
async function contactsByUser(req, res) {
  try {
    const userId = req.params.userId;
    if (String(userId) !== String(req.userId)) {
      return res.status(403).json({ message: 'Chỉ xem được danh bạ của chính mình.' });
    }
    const list = await Contact.find({ owner: userId }).sort({ fullName: 1 }).populate('group', 'name');
    res.json({ userId, count: list.length, contacts: list });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** 2. Liên hệ thuộc nhóm tên (vd: "Bạn bè") */
async function contactsByGroupName(req, res) {
  try {
    const name = (req.query.name || 'Bạn bè').trim();
    const groups = await Group.find({ owner: req.userId, name });
    if (!groups.length) {
      return res.json({ groupName: name, count: 0, contacts: [], message: 'Không có nhóm trùng tên.' });
    }
    const groupIds = groups.map((g) => g._id);
    const contacts = await Contact.find({ owner: req.userId, group: { $in: groupIds } })
      .sort({ fullName: 1 })
      .populate('group', 'name');
    res.json({ groupName: name, count: contacts.length, contacts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** 3. Tìm liên hệ theo tên chính xác */
async function contactsByExactName(req, res) {
  try {
    const fullName = (req.query.fullName || 'Nguyễn Văn A').trim();
    const contacts = await Contact.find({ owner: req.userId, fullName })
      .populate('group', 'name');
    res.json({ fullName, count: contacts.length, contacts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** 4. Liên hệ yêu thích */
async function favoriteContacts(req, res) {
  try {
    const contacts = await Contact.find({ owner: req.userId, isFavorite: true })
      .sort({ fullName: 1 })
      .populate('group', 'name');
    res.json({ count: contacts.length, contacts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** 5. Sắp xếp danh bạ theo tên tăng dần (minh họa pipeline) */
async function contactsSortedByNameAsc(req, res) {
  try {
    const pipeline = [
      ownerMatch(req.userId),
      { $sort: { fullName: 1 } },
      {
        $lookup: {
          from: 'groups',
          localField: 'group',
          foreignField: '_id',
          as: 'groupDoc',
        },
      },
      {
        $addFields: {
          groupName: { $arrayElemAt: ['$groupDoc.name', 0] },
        },
      },
      { $project: { groupDoc: 0 } },
    ];
    const contacts = await Contact.aggregate(pipeline);
    res.json({ sort: { fullName: 1 }, count: contacts.length, contacts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** 6. Công ty FPT */
async function contactsByCompany(req, res) {
  try {
    const company = (req.query.company || 'FPT').trim();
    const contacts = await Contact.find({
      owner: req.userId,
      company: new RegExp(`^${company.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    })
      .sort({ fullName: 1 })
      .populate('group', 'name');
    res.json({ company, count: contacts.length, contacts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** 7. Hà Nội + nhóm "Công việc" */
async function contactsHanoiWork(req, res) {
  try {
    const city = (req.query.city || 'Hà Nội').trim();
    const groupName = (req.query.groupName || 'Công việc').trim();
    const pipeline = [
      ownerMatch(req.userId),
      {
        $lookup: {
          from: 'groups',
          localField: 'group',
          foreignField: '_id',
          as: 'g',
        },
      },
      { $unwind: '$g' },
      {
        $match: {
          'address.city': new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
          'g.name': groupName,
          'g.owner': new mongoose.Types.ObjectId(req.userId),
        },
      },
      { $sort: { fullName: 1 } },
      {
        $project: {
          fullName: 1,
          phone: 1,
          email: 1,
          address: 1,
          company: 1,
          isFavorite: 1,
          createdAt: 1,
          updatedAt: 1,
          groupId: '$g._id',
          groupName: '$g.name',
        },
      },
    ];
    const contacts = await Contact.aggregate(pipeline);
    res.json({ city, groupName, count: contacts.length, contacts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** 8. Liên hệ kèm tên nhóm ($lookup) */
async function contactsWithGroupName(req, res) {
  try {
    const pipeline = [
      ownerMatch(req.userId),
      {
        $lookup: {
          from: 'groups',
          localField: 'group',
          foreignField: '_id',
          as: 'groupInfo',
        },
      },
      { $unwind: '$groupInfo' },
      {
        $addFields: {
          groupName: '$groupInfo.name',
        },
      },
      {
        $project: {
          groupInfo: 0,
        },
      },
      { $sort: { fullName: 1 } },
    ];
    const contacts = await Contact.aggregate(pipeline);
    res.json({ count: contacts.length, contacts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** 9. Thống kê số liên hệ theo thành phố */
async function statsByCity(req, res) {
  try {
    const pipeline = [
      ownerMatch(req.userId),
      {
        $group: {
          _id: { $ifNull: ['$address.city', ''] },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      {
        $project: {
          city: '$_id',
          count: 1,
          _id: 0,
        },
      },
    ];
    const rows = await Contact.aggregate(pipeline);
    res.json({ stats: rows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** 10. Top 3 nhóm có nhiều liên hệ nhất */
async function topGroupsByContacts(req, res) {
  try {
    const limit = Math.min(Number(req.query.limit) || 3, 50);
    const pipeline = [
      ownerMatch(req.userId),
      { $group: { _id: '$group', contactCount: { $sum: 1 } } },
      { $sort: { contactCount: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'groups',
          localField: '_id',
          foreignField: '_id',
          as: 'g',
        },
      },
      { $unwind: '$g' },
      {
        $project: {
          groupId: '$_id',
          groupName: '$g.name',
          contactCount: 1,
          _id: 0,
        },
      },
    ];
    const rows = await Contact.aggregate(pipeline);
    res.json({ top: rows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** 11. Số điện thoại trùng (trong phạm vi user) */
async function duplicatePhones(req, res) {
  try {
    const pipeline = [
      ownerMatch(req.userId),
      { $group: { _id: '$phone', ids: { $push: '$_id' }, names: { $push: '$fullName' }, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
      { $sort: { count: -1 } },
    ];
    const rows = await Contact.aggregate(pipeline);
    res.json({ duplicates: rows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** 12. Liên hệ chưa từng có tương tác */
async function contactsWithoutInteraction(req, res) {
  try {
    const pipeline = [
      ownerMatch(req.userId),
      {
        $lookup: {
          from: 'interactions',
          localField: '_id',
          foreignField: 'contact',
          as: 'ints',
        },
      },
      { $match: { ints: { $size: 0 } } },
      { $project: { ints: 0 } },
      { $sort: { fullName: 1 } },
    ];
    const contacts = await Contact.aggregate(pipeline);
    res.json({ count: contacts.length, contacts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** 13. Số lần tương tác trung bình mỗi liên hệ (kể cả liên hệ 0 lần) */
async function avgInteractionsPerContact(req, res) {
  try {
    const totalContacts = await Contact.countDocuments({ owner: req.userId });
    const agg = await Interaction.aggregate([
      {
        $lookup: {
          from: 'contacts',
          localField: 'contact',
          foreignField: '_id',
          as: 'c',
        },
      },
      { $unwind: '$c' },
      { $match: { 'c.owner': new mongoose.Types.ObjectId(req.userId) } },
      { $count: 'total' },
    ]);
    const totalInteractions = agg[0]?.total || 0;
    const averagePerContact = totalContacts ? totalInteractions / totalContacts : 0;

    const perContact = await Interaction.aggregate([
      {
        $lookup: {
          from: 'contacts',
          localField: 'contact',
          foreignField: '_id',
          as: 'c',
        },
      },
      { $unwind: '$c' },
      { $match: { 'c.owner': new mongoose.Types.ObjectId(req.userId) } },
      { $group: { _id: '$contact', interactionCount: { $sum: 1 }, fullName: { $first: '$c.fullName' } } },
      { $sort: { interactionCount: -1 } },
    ]);

    res.json({
      totalContacts,
      totalInteractions,
      averagePerContact: Math.round(averagePerContact * 1000) / 1000,
      byContact: perContact,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

/** 14. Thống kê liên hệ tạo theo tháng */
async function contactsCreatedByMonth(req, res) {
  try {
    const pipeline = [
      ownerMatch(req.userId),
      {
        $group: {
          _id: {
            y: { $year: '$createdAt' },
            m: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.y': 1, '_id.m': 1 } },
      {
        $project: {
          year: '$_id.y',
          month: '$_id.m',
          count: 1,
          label: {
            $concat: [
              { $toString: '$_id.y' },
              '-',
              {
                $cond: {
                  if: { $lt: ['$_id.m', 10] },
                  then: { $concat: ['0', { $toString: '$_id.m' }] },
                  else: { $toString: '$_id.m' },
                },
              },
            ],
          },
          _id: 0,
        },
      },
    ];
    const rows = await Contact.aggregate(pipeline);
    res.json({ byMonth: rows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = {
  contactsByUser,
  contactsByGroupName,
  contactsByExactName,
  favoriteContacts,
  contactsSortedByNameAsc,
  contactsByCompany,
  contactsHanoiWork,
  contactsWithGroupName,
  statsByCity,
  topGroupsByContacts,
  duplicatePhones,
  contactsWithoutInteraction,
  avgInteractionsPerContact,
  contactsCreatedByMonth,
};
