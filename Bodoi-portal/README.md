# Bodoi Portal

Ứng dụng web doanh nghiệp mô phỏng trên nền tảng **Node.js / Express** (cổng mặc định `3000`), tích hợp `express-session`, `keycloak-connect`, `ejs` và `winston`, kết nối với realm `Bodoi-corp` trên **Keycloak** thông qua file cấu hình `config/keycloak.js`.

## Giới thiệu ứng dụng

* **Các vùng chức năng & tài nguyên:** Public Area, User Profile, HR Zone, Finance Zone, IT Zone, Admin Zone và Document Repository.
* **Cơ chế chính:**
  * Khởi tạo phiên làm việc và client Keycloak dựa trên các biến môi trường trong `config/keycloak.js`.
  * Thực thi kiểm soát truy cập theo vai trò (**RBAC**) và đối chiếu ngữ cảnh truy cập (`user_baseline.json`, `deviceFp`).
  * Ghi nhận log phục vụ giám sát và điều tra sự cố tại thư mục `logs/` (`audit.json`, `http.log`, `exceptions.log`).

## Cách thay đổi Secret và cấu hình môi trường

Vì script `npm start` và `npm run dev` đều sử dụng cờ `--env-file=.env`, bạn cần tạo file `.env` trong thư mục `Bodoi-portal/` trước khi chạy ứng dụng:

1. Sao chép từ file mẫu `.env.example`:

```bash
cp .env.example .env

```

2. Mở file `.env` và cập nhật các biến môi trường:

```env
# App
PORT=3000
NODE_ENV=development

# Session
SESSION_SECRET=my-super-secret-key

# Keycloak
KEYCLOAK_REALM=Bodoi-corp
KEYCLOAK_AUTH_SERVER_URL=http://localhost:8080
KEYCLOAK_CLIENT_ID=Bodoi-portal
KEYCLOAK_CLIENT_SECRET=your-client-secret-here

```

* **`KEYCLOAK_CLIENT_SECRET`:** Thay `your-client-secret-here` bằng Client Secret thực tế của client `Bodoi-portal` trong realm `Bodoi-corp` trên Keycloak (lấy tại tab **Credentials** của client).
* **`SESSION_SECRET`:** Thay `my-super-secret-key` bằng chuỗi bí mật riêng cho session của bạn (nếu không đặt, `config/keycloak.js` sẽ dùng giá trị dự phòng `'Bodoi-secret'`).
* **`PORT`, `NODE_ENV`, `KEYCLOAK_REALM`, `KEYCLOAK_AUTH_SERVER_URL`, `KEYCLOAK_CLIENT_ID`:** Điều chỉnh theo địa chỉ Keycloak và cổng chạy ứng dụng (mặc định `3000`) trong môi trường lab của bạn.

> Lưu ý: Không đẩy file `.env` chứa secret thật lên Git.

## Cách chạy ứng dụng

Cài đặt dependencies trước khi chạy (nếu chưa có thư mục `node_modules`):

```bash
npm install

```

* **Chạy ứng dụng (`node --env-file=.env app.js`):**

```bash
npm start

```

* **Chạy chế độ phát triển có tự động theo dõi thay đổi file (`node --watch --env-file=.env app.js`):**

```bash
npm run dev

```

Sau khi khởi động thành công, truy cập ứng dụng tại `http://localhost:3000` (hoặc cổng bạn đã cấu hình ở `PORT`).

```
