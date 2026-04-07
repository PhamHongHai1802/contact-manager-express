# Báo cáo: Ứng dụng Quản lý danh bạ (JavaScript + MongoDB)

## 1. Thiết kế collections

### 1.1. `users` (tối thiểu theo đề)

| Trường        | Kiểu     | Mô tả                          |
|---------------|----------|--------------------------------|
| `_id`         | ObjectId | Khóa chính                     |
| `fullName`    | String   | Họ tên người dùng              |
| `email`       | String   | Email đăng nhập (unique)       |
| `passwordHash`| String   | Mật khẩu đã băm (bcrypt)       |
| `createdAt`   | Date     | Ngày tạo (timestamps)          |
| `updatedAt`   | Date     | Ngày cập nhật                  |

### 1.2. `groups`

| Trường      | Kiểu     | Mô tả                                |
|-------------|----------|--------------------------------------|
| `_id`       | ObjectId | Khóa chính                           |
| `name`      | String   | Tên nhóm (vd: Bạn bè, Công việc)     |
| `owner`     | ObjectId | Tham chiếu `users._id` (người sở hữu) |
| `createdAt` | Date     |                                      |
| `updatedAt` | Date     |                                      |

### 1.3. `contacts`

| Trường       | Kiểu     | Mô tả                                      |
|--------------|----------|--------------------------------------------|
| `_id`        | ObjectId | Khóa chính                                 |
| `fullName`   | String   | Họ tên liên hệ                             |
| `phone`      | String   | Số điện thoại                              |
| `email`      | String   | Email                                      |
| `address`    | Object   | `detail` (địa chỉ chi tiết), `city` (tỉnh/thành) |
| `company`    | String   | Công ty                                    |
| `group`      | ObjectId | Nhóm liên hệ → `groups._id`                |
| `owner`      | ObjectId | Người sở hữu → `users._id`                 |
| `isFavorite` | Boolean  | Liên hệ yêu thích                          |
| `createdAt`  | Date     | Ngày tạo                                   |
| `updatedAt`  | Date     | Ngày cập nhật                              |

### 1.4. `interactions` (bổ sung cho tương tác — đề yêu cầu thống kê / lọc theo tương tác)

| Trường      | Kiểu     | Mô tả                                      |
|-------------|----------|--------------------------------------------|
| `_id`       | ObjectId | Khóa chính                                 |
| `contact`   | ObjectId | Liên hệ → `contacts._id`                  |
| `user`      | ObjectId | User thực hiện → `users._id`              |
| `type`      | String   | `call` \| `sms` \| `email` \| `meeting` \| `other` |
| `createdAt` | Date     | Thời điểm tương tác                        |
| `updatedAt` | Date     |                                            |

Đề bài yêu cầu **tối thiểu 3** collection (`users`, `groups`, `contacts`); project dùng thêm `interactions` để thực hiện đúng các câu: *chưa từng tương tác*, *trung bình số lần tương tác*.

---

## 2. Quan hệ dữ liệu

- **User 1 — N Group**: Mỗi nhóm có trường `owner` trỏ tới một user; một user có nhiều nhóm.
- **User 1 — N Contact**: Mỗi liên hệ có `owner`; một user có nhiều liên hệ.
- **Group 1 — N Contact**: Mỗi liên hệ thuộc một `group`; một nhóm có nhiều liên hệ.
- **Contact 1 — N Interaction**: Một liên hệ có thể có nhiều bản ghi tương tác; mỗi interaction gắn với một `contact` và một `user`.

Sơ đồ logic:

```text
users (1) ──< groups (N)
users (1) ──< contacts (N)
groups (1) ──< contacts (N)
contacts (1) ──< interactions (N)
```

---

## 3. Danh sách API

**Auth (không cần token)**

| Phương thức | Đường dẫn | Mô tả |
|-------------|-----------|--------|
| POST | `/api/auth/register` | Đăng ký (`fullName`, `email`, `password`) |
| POST | `/api/auth/login` | Đăng nhập → JWT |

**Các route sau cần header `Authorization: Bearer <token>`**

### Users

| Phương thức | Đường dẫn | Mô tả |
|-------------|-----------|--------|
| GET | `/api/users` | Liệt kê users |
| GET | `/api/users/:id` | Chi tiết user |
| POST | `/api/users` | Tạo user (full CRUD) |
| PUT | `/api/users/:id` | Cập nhật |
| DELETE | `/api/users/:id` | Xóa |

### Groups (theo `owner` = user đăng nhập)

| Phương thức | Đường dẫn | Mô tả |
|-------------|-----------|--------|
| GET | `/api/groups` | Danh sách nhóm của tôi |
| GET | `/api/groups/:id` | Chi tiết |
| POST | `/api/groups` | Tạo (`name`) |
| PUT | `/api/groups/:id` | Sửa |
| DELETE | `/api/groups/:id` | Xóa |

### Contacts (tìm kiếm & sắp xếp qua query)

| Phương thức | Đường dẫn | Mô tả |
|-------------|-----------|--------|
| GET | `/api/contacts` | Danh sách. Query: `q` (tìm theo tên/sđt/email/công ty/địa chỉ), `group`, `company`, `city`, `isFavorite`, `sortBy`, `order` (`asc`\|`desc`) |
| GET | `/api/contacts/:id` | Chi tiết + populate tên nhóm |
| POST | `/api/contacts` | Tạo |
| PUT | `/api/contacts/:id` | Sửa |
| DELETE | `/api/contacts/:id` | Xóa |

### Interactions (CRUD + phục vụ thống kê)

| Phương thức | Đường dẫn | Mô tả |
|-------------|-----------|--------|
| GET | `/api/interactions` | Lịch sử tương tác (optional `contact`) |
| GET | `/api/interactions/:id` | Chi tiết |
| POST | `/api/interactions` | Ghi tương tác (`contact`, `type`) |
| PUT | `/api/interactions/:id` | Sửa `type` |
| DELETE | `/api/interactions/:id` | Xóa |

### Báo cáo / truy vấn nâng cao (`/api/reports`)

| GET | Đường dẫn | Ứng với yêu cầu đề |
|-----|-----------|-------------------|
| `/api/reports/contacts-by-user/:userId` | Tất cả liên hệ của user (chỉ đúng `userId` của token) |
| `/api/reports/by-group-name?name=Bạn+bè` | Liên hệ thuộc nhóm tên … |
| `/api/reports/by-exact-name?fullName=Nguyễn+Văn+A` | Tìm theo tên chính xác |
| `/api/reports/favorites` | Liên hệ yêu thích |
| `/api/reports/sorted-by-name-asc` | Sắp xếp tên A→Z (aggregation) |
| `/api/reports/by-company?company=FPT` | Theo công ty |
| `/api/reports/hanoi-work-group` | Hà Nội + nhóm “Công việc” (query `city`, `groupName`) |
| `/api/reports/with-group-name` | Liên hệ + `groupName` (`$lookup`) |
| `/api/reports/stats-by-city` | Đếm theo thành phố |
| `/api/reports/top-groups?limit=3` | Top nhóm nhiều liên hệ |
| `/api/reports/duplicate-phones` | SĐT trùng trong danh bạ user |
| `/api/reports/no-interaction` | Chưa có tương tác |
| `/api/reports/avg-interactions` | TB số lần tương tác / mỗi liên hệ |
| `/api/reports/created-by-month` | Số liên hệ tạo theo tháng |

---

## 4. Giải thích 5 câu truy vấn (MongoDB aggregation / filter)

### 4.1. Lấy tất cả liên hệ của user A

- **Ý tưởng**: Lọc `contacts` với `owner` = `ObjectId` của user A, có thể `populate('group')` để lấy tên nhóm.
- **Trong code**: `Contact.find({ owner: userId }).populate('group', 'name')`.

### 4.2. Hiển thị liên hệ kèm tên group

- **Ý tưởng**: `$lookup` từ `contacts` sang `groups` theo `contacts.group = groups._id`, sau đó thêm trường `groupName` từ mảng kết quả.
- **Pipeline**: `$match` (owner) → `$lookup` `{ from: 'groups', localField: 'group', foreignField: '_id', as: 'groupInfo' }` → `$unwind` → `$addFields: { groupName: '$groupInfo.name' }`.

### 4.3. Top 3 group có nhiều liên hệ nhất

- **Ý tưởng**: Nhóm theo `group`, đếm `contactCount`, sort giảm dần, `limit 3`, rồi lookup tên nhóm.
- **Pipeline**: `$match` owner → `$group: { _id: '$group', contactCount: { $sum: 1 } }` → `$sort` → `$limit` → `$lookup` groups.

### 4.4. Tìm liên hệ có số điện thoại trùng

- **Ý tưởng**: `$group` theo `phone`, đếm số document; giữ nhóm có `count > 1`.
- **Pipeline**: `$match` owner → `$group: { _id: '$phone', count: { $sum: 1 }, ids: { $push: '$_id' } }` → `$match: { count: { $gt: 1 } }`.

### 4.5. Liên hệ chưa từng có tương tác

- **Ý tưởng**: `$lookup` sang `interactions` theo `contact`; giữ document có mảng lookup rỗng (`$size: 0`).
- **Pipeline**: `$match` owner → `$lookup` `{ from: 'interactions', localField: '_id', foreignField: 'contact', as: 'ints' }` → `$match: { ints: { $size: 0 } }`.

---

## 5. Chạy thử

1. Cài MongoDB, tạo DB (mặc định URI trong `.env.example`).
2. `cd contact-manager-express && npm install`
3. Copy `.env.example` → `.env`, chỉnh `MONGODB_URI`, `JWT_SECRET`.
4. `npm run seed` — tạo **User A**: `usera@example.com` / `123456`.
5. `npm start` — API cổng `3001` (hoặc `PORT` trong `.env`).
6. Đăng nhập lấy token, gọi các `GET /api/reports/...` với header Bearer.
