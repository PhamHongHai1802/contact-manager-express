/**
 * Dữ liệu mẫu cho báo cáo & kiểm thử truy vấn.
 * Chạy: npm run seed  (cần MongoDB)
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Group = require('../models/Group');
const Contact = require('../models/Contact');
const Interaction = require('../models/Interaction');

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/contact_manager';

async function run() {
  await mongoose.connect(uri);
  console.log('Đã kết nối', uri);

  await Interaction.deleteMany({});
  await Contact.deleteMany({});
  await Group.deleteMany({});
  await User.deleteMany({});

  const passwordHash = await bcrypt.hash('123456', 10);
  const userA = await User.create({
    fullName: 'User A',
    email: 'usera@example.com',
    passwordHash,
  });

  const gBanBe = await Group.create({ name: 'Bạn bè', owner: userA._id });
  const gCongViec = await Group.create({ name: 'Công việc', owner: userA._id });
  const gGiaDinh = await Group.create({ name: 'Gia đình', owner: userA._id });

  const c1 = await Contact.create({
    fullName: 'Nguyễn Văn A',
    phone: '0901111111',
    email: 'nguyenvana@mail.com',
    address: { detail: '1 Trần Hưng Đạo', city: 'Hà Nội' },
    company: 'FPT',
    group: gCongViec._id,
    owner: userA._id,
    isFavorite: true,
  });

  await Contact.create({
    fullName: 'Trần Thị B',
    phone: '0900000001',
    email: 'b@mail.com',
    address: { detail: '2 Lê Lợi', city: 'Hà Nội' },
    company: 'FPT',
    group: gBanBe._id,
    owner: userA._id,
    isFavorite: false,
  });

  const cDup = await Contact.create({
    fullName: 'Lê Văn C',
    phone: '0900000001',
    email: 'c@mail.com',
    address: { detail: '3 Nguyễn Huệ', city: 'TP.HCM' },
    company: 'VNG',
    group: gBanBe._id,
    owner: userA._id,
    isFavorite: true,
  });

  const cNoInt = await Contact.create({
    fullName: 'Phạm Không Tương Tác',
    phone: '0909999999',
    email: 'no@mail.com',
    address: { detail: '4', city: 'Đà Nẵng' },
    company: 'ABC',
    group: gGiaDinh._id,
    owner: userA._id,
    isFavorite: false,
  });

  await Contact.create({
    fullName: 'Hoàng Hà Nội Việc',
    phone: '0908888888',
    email: 'hn@mail.com',
    address: { detail: '5 Cầu Giấy', city: 'Hà Nội' },
    company: 'FPT',
    group: gCongViec._id,
    owner: userA._id,
    isFavorite: false,
  });

  await Interaction.create({ contact: c1._id, user: userA._id, type: 'call' });
  await Interaction.create({ contact: c1._id, user: userA._id, type: 'email' });
  await Interaction.create({ contact: cDup._id, user: userA._id, type: 'sms' });

  console.log('--- Seed xong ---');
  console.log('User A: email usera@example.com | password 123456');
  console.log('userId:', String(userA._id));
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
