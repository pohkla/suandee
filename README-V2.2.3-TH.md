# SuanJai V2.2.3 — Private User Management (release candidate)

ฐาน V2.2.2: ใช้ Supabase project และบัญชี Owner เดิมที่เป็น Super Admin อยู่แล้ว ไม่ส่งอีเมลเชิญในการสร้างบัญชีใหม่

## สิ่งที่เพิ่ม
- ปุ่มจัดการผู้ใช้งานมุมขวาบนเฉพาะ Super Admin, ฟอร์มชื่อ อีเมล รหัสผ่าน ยืนยันรหัสผ่าน บทบาท Workspace
- Owner ใหม่ได้ Workspace ใหม่พร้อมสวนหลักว่าง; Admin/Member/Viewer เข้าร่วม Workspace เดิม (หนึ่งบัญชีต่อหนึ่ง Workspace)
- รายชื่อผู้ใช้, เปลี่ยนชื่อ, เปลี่ยนบทบาทที่ไม่ใช่ Owner, ตั้งรหัสผ่านใหม่, ระงับ/เปิดสิทธิ์เข้าถึงข้อมูล, Audit ล่าสุด
- ปุ่มเปลี่ยนรหัสผ่านด้วยตนเองและออกจากระบบด้านบน
- ไม่ให้ผู้ใช้สร้าง Workspace เองหรือใช้ RPC คำเชิญเดิม; การแก้บทบาทส่วนกลางอยู่ที่ Super Admin เท่านั้นในรุ่นนี้
- เก็บชื่อ cache/session เดิมเพื่อไม่ทิ้ง pending data

## ติดตั้งตามลำดับ (ทดสอบ staging ก่อน)
1. สำรองฐานข้อมูลและส่งออก JSON ที่มีข้อมูลรอ sync จากทุกเครื่องก่อนเปลี่ยนรุ่น. หยุดใช้งานรุ่นเก่าชั่วคราว.
2. แตก ZIP แล้วคัดลอกไฟล์ภายในลง root โปรเจกต์ที่มี package.json (ไม่สร้างโฟลเดอร์ซ้อน). อย่าทับ .git หรือ .gitignore ของเดิม; รักษา recovery codes นอก repository. ลบ/ย้าย public/index_old.html และ supabase/migrations/001_initial_schema_old.sql ออกจากโครงการถ้ายังเหลืออยู่.
3. npm install; npm test; npm run build. ตั้ง SUPABASE_URL และ SUPABASE_PUBLISHABLE_KEY เดิมใน PowerShell ก่อน build แบบ Cloud.
4. Supabase Auth: ปิด Allow new users to sign up, คง Email provider. ลบ Edge Function admin-invite-user หากเคย deploy; ห้ามเปิด API เก่าไว้. ไม่ต้องตั้ง SMTP สำหรับการสร้างบัญชี.
5. ฐาน Production ที่ติดตั้ง 001–003 และ rename แล้ว: รันเฉพาะ 004_private_user_management.sql ทั้งไฟล์ใน SQL Editor หลังตรวจสอบ backup และทดสอบ staging. ห้ามรัน 001–003 ซ้ำ. 004 สร้าง account_controls, restrictive RLS และ RPC เฉพาะ service_role. SQL ยังไม่ได้ทดสอบกับ PostgreSQL จริงในสภาพแวดล้อมนี้.
6. ติดตั้ง Supabase CLI และ login ตามเอกสาร แล้วจาก root: `supabase link --project-ref fygyihwlruszwuveayqn`; `supabase secrets set APP_ORIGINS="https://suanjai.vercel.app,http://127.0.0.1:8080,http://localhost:8080"`; `supabase functions deploy admin-create-user --no-verify-jwt`. Function ตรวจ JWT ด้วย auth.getUser() เองและตรวจ Super Admin ทุกคำขอ; ไม่ใช่ public admin access. SUPABASE_SERVICE_ROLE_KEY ใช้เฉพาะ Edge Function ซึ่ง Supabase จัดให้ ห้ามนำไปไว้ frontend. เพิ่ม preview origin แบบเจาะจงสำหรับ UAT.
7. npm run dev ด้วย Cloud config; เข้าบัญชี Owner เดิม. เปิดจัดการผู้ใช้งาน สร้าง Member และ Viewer ทดสอบใน staging. ทดสอบ Owner ใหม่และแยกข้อมูล, non-admin call API ได้ 403, anonymous 401, viewer เขียนไม่ได้, บัญชีระงับอ่านและเขียนไม่ได้แม้ถือ JWT เดิม, เปลี่ยนรหัสผ่าน, Logout, audit และ pending/conflict. ทดสอบ API จริงก่อน Production.
8. Deploy Vercel Preview หลังตั้ง env และตรวจ git diff. เปิด Production หลัง UAT ผ่านเท่านั้น.

## ข้อจำกัดที่ต้องทราบ
- ไม่บังคับเปลี่ยนรหัสผ่านครั้งแรก; ผู้ใช้เปลี่ยนเองภายหลังตามคำขอ. ไม่มีการส่งอีเมลเชิญ. Forgot password เดิมจะต้องตั้ง SMTP หากต้องการใช้งาน.
- การระงับใช้ RLS ตัดสิทธิ์ข้อมูลสวน ไม่ใช่การ revoke Auth JWT ทุก session; สำเนาที่เคยดาวน์โหลด/ออฟไลน์ไม่สามารถเรียกคืนได้. การ reset รหัสผ่านไม่รับรองการยกเลิก access token เดิมทันที.
- ยังไม่รองรับย้าย Workspace, ลบบัญชี, เพิ่มบัญชีที่มีอีเมลเดิมซ้ำ หรือ Super Admin หลายคนผ่าน UI. การจัดการสมาชิกเดิม Owner/Admin เปลี่ยนเป็นอ่านรายชื่อ โดยย้าย mutation ให้ Super Admin เพื่อปิดเส้นทางเดิม. รายชื่อแบ่งหน้า 100 บัญชี; ข้อมูลประกอบ REST มีข้อจำกัดจำนวนแถว ค่าเริ่มต้นเหมาะกับระบบขนาดเล็ก.
- Auth create และ DB provisioning เป็นคนละบริการ; เมื่อ provisioning error มีการพยายามลบบัญชีที่เพิ่งสร้าง หากลบไม่สำเร็จต้องตรวจบัญชีค้างด้วยผู้ดูแล. การ reset/edit Auth มี audit ก่อนและหลัง แต่ไม่ใช่ transaction เดียวกัน.
- 7 tests เดิมและ 3 source-guard tests ใหม่ ไม่ใช่ live SQL/Edge Function tests. ไม่มีการ deploy หรือแก้ DB จริงในรอบจัดชุดนี้. Edge TypeScript ยังไม่ได้ตรวจด้วย Deno compiler.
