# รับช่วงพัฒนา SuanJai V2.2.4 — Private Membership Edition

## Baseline และการเริ่มงาน

วันที่ 10 ธันวาคม 2026 ตรวจพบว่า main, origin/main และ tag v2.2.4 ตรงกับ commit 4c1c2259038f63d6f7cf63299977ce7d54e354ab ทั้ง package.json และ cache ของ Service Worker ระบุ 2.2.4 การตรวจนี้ยืนยัน Git release ส่วน commit ที่ Vercel ให้บริการและการตั้งค่า Supabase จริงต้องตรวจแยกจาก repository

ใช้ Node.js 20+ ในโฟลเดอร์โปรเจกต์ รันตามลำดับ

    npm ci
    npm test
    npm run dev

เปิด http://127.0.0.1:8080 โหมด local ใช้งานได้โดยไม่มีบัญชี Cloud เมื่อต้องทดสอบ integration ให้ตั้ง SUPABASE_URL และ SUPABASE_PUBLISHABLE_KEY ของโครงการทดสอบใน shell ก่อน build ทั้งคู่ .env.example เป็นตัวอย่าง สคริปต์ไม่ได้โหลดไฟล์นี้เอง ห้ามใช้ production project fygyihwlruszwuveayqn ทดสอบ

## แผนที่ซอร์สและการไหลของข้อมูล

| ตำแหน่ง | หน้าที่ |
|---|---|
| public/index.html | หน้า PWA ภาษาไทย รวม CSS, UI, state, การคำนวณ, persistence และ Supabase REST client ในไฟล์เดียว |
| public/sw.js, manifest.webmanifest และไอคอน | ติดตั้งแอปและ cache app shell ใช้ network ก่อนสำหรับ navigation และ cloud config |
| scripts/build.mjs, public/cloud-config.js | สร้าง dist ใหม่ คัดลอก assets และเขียน public config จาก environment ตรวจรูปแบบ publishable key และบังคับ config สำหรับ production |
| scripts/serve.mjs, vercel.json | เสิร์ฟไฟล์ 6 รายการบน loopback ในเครื่อง และกำหนดการ build/static hosting บน Vercel |
| supabase/migrations/ | ลำดับวิวัฒนาการ schema และสิทธิ์ 001–004 |
| supabase/functions/admin-create-user/index.ts | Deno Edge Function สำหรับบัญชีและ directory ใช้ Supabase Admin API ฝั่ง server |
| tests/ | smoke ตรวจ assets, syntax, build และ UI hooks ส่วน cloud-integrity จำลองสถานะ sync และ private-management ตรวจ source guards กับพฤติกรรมฟอร์ม |
| docs/, README*, CHANGELOG*, ROADMAP.md | ข้อกำหนด ออกแบบ แผน UAT และประวัติรุ่น อ่าน CHANGELOG-V2.2.4.md ร่วมกับ README-V2.2.3-TH.md สำหรับ private membership |

ผู้ใช้บันทึกสวน กิจกรรม วัตถุดิบ ผลเก็บเกี่ยวแยกเกรด การส่งสินค้าให้ลูกค้า รายรับ สถานะชำระเงิน และค่าใช้จ่าย Dashboard ประวัติกิจกรรม และรายงานเปรียบเทียบสวนอ่านจากข้อมูลชุดเดียวกัน ปฏิทินรองรับงานตามแผน งานซ้ำ การทำเครื่องหมายเสร็จและ ICS งานตามแผนแยกจากรายการกิจกรรมจริง การส่งออก JSON ใช้สำรองและนำกลับ ส่วน CSV ใช้งานต่อภายนอก

ในโหมด Cloud ผู้ใช้เข้าสู่ระบบผ่าน Supabase Auth จากนั้น client อ่านสถานะบัญชีและ membership เพื่อเลือก workspace การแก้ไขสร้าง snapshot และสถานะ pending ใน localStorage ก่อนส่งผ่าน PostgREST มี Web Locks คุมการเปิดหลายหน้าต่าง ซิงก์เมื่อเริ่มงาน หลังแก้ไข เมื่อกลับออนไลน์หรือกลับมาหน้าแอป ทุก 30 วินาทีขณะเปิดหน้า และเมื่อผู้ใช้สั่ง ระบบเทียบ revision และ last_op ก่อนยอมรับผล หากขัดแย้ง ผู้ใช้เลือกข้อมูลทั้งชุดหลังสำรองและอ่านกลับเพื่อตรวจทั้งสองฝั่ง หาก cache ที่มีงานค้างอ่านไม่ได้ ระบบระงับการเขียนและ sync

## ฐานข้อมูลและสิทธิ์

| Migration | โครงสร้างและผลต่อรุ่นปัจจุบัน |
|---|---|
| 001 | suanjai_workspaces มี owner_id เป็น PK อ้างถึง auth.users, revision, last_op, updated_at และ payload JSONB version 6 ประกอบด้วย gardens, records, deliveries, expenses, tasks ขนาดสูงสุด 3,000,000 ไบต์ Trigger บังคับเพิ่ม revision ทีละหนึ่ง |
| 002 | suanjai_workspace_memberships ผูก user กับ workspace และ role มี unique index ที่ user_id จึงมีหลาย workspace ในระบบ แต่บัญชีหนึ่งอยู่ได้แห่งเดียว ตาราง suanjai_workspace_invites เป็นของระบบเดิม |
| 003 | suanjai_platform_admins ระบุ Super Admin แยกจากบทบาทใน workspace ส่วน suanjai_admin_audit_logs บันทึกผู้กระทำ การกระทำ และเป้าหมาย |
| 004 | suanjai_account_controls เก็บสถานะ suspended เพิ่ม restrictive RLS ปิดการสร้าง workspace โดย client และถอนสิทธิ์ RPC คำเชิญ/แก้สมาชิกเดิม ให้ service_role เรียก provisioning และ account management RPC |

Owner, Admin และ Member เขียน snapshot ภายใน workspace ที่มีสิทธิ์ได้ ส่วน Viewer อ่านอย่างเดียว การเป็น Workspace Admin ไม่ให้สิทธิ์สร้างบัญชี Edge Function ตรวจ Origin, bearer token, platform role และสถานะระงับบัญชีก่อนใช้ service role ของ server สร้าง Auth user ด้วยรหัสผ่านที่กำหนดและยืนยันอีเมลให้โดยตรง จากนั้น provision workspace ใหม่สำหรับ Owner หรือ membership ใน workspace ที่เลือกสำหรับอีกสามบทบาท ผู้ใช้เปลี่ยนรหัสตนเองได้ Super Admin ดู directory เปลี่ยนชื่อ รีเซ็ตรหัส เปลี่ยนบทบาทที่รองรับ ระงับและเปิดสิทธิ์ พร้อมบันทึก audit การปิด public signup ที่ Auth provider เป็นเงื่อนไข deployment ซึ่งการตรวจซอร์สยืนยันแทนไม่ได้

## ผลตรวจและลำดับงานรุ่นถัดไป

- เครื่องรับช่วงใช้ Node 24.22.1 และ npm 11.19.1 ติดตั้งจาก lockfile แบบ offline สำเร็จ ไม่มี npm dependency ของแอป Tests ผ่าน 11/11 ไม่มีรายการข้าม และ npm run build ผ่านในโหมด local การทดสอบ cloud build ใช้ค่า dummy
- ลำดับแรกให้ทดสอบกับ staging ตาม docs/TEST_PLAN.md เพิ่มกรณี Owner ใหม่ บทบาททั้งสี่ การแยกสอง workspace และ suspension รวมถึงตรวจว่า Auth ปิด signup จริง Tests ที่ผ่านยังไม่ครอบคลุม Postgres RLS, Auth หรือ Edge Function ที่รันจริง
- ทดสอบสองอุปกรณ์แก้ข้อมูลพร้อมกัน พื้นที่จัดเก็บเต็ม เปิด PWA ใหม่ขณะ offline และกู้คืน backup บน Android/iOS โดยเฉพาะการเริ่มแอปที่เรียก resolveWorkspace ผ่านเครือข่ายก่อน sync การมี app shell ใน cache อย่างเดียวไม่ยืนยันว่าเปิดงาน Cloud แบบ offline ได้
- Snapshot ทั้งชุดมีเพดานขนาดและเกิด conflict แม้แก้คนละรายการ localStorage เก็บ session และข้อมูลในเครื่องโดยไม่มีการเข้ารหัสระดับแอป ควรวัดขนาดและความถี่ conflict ก่อนพิจารณา IndexedDB หรือ record-level sync โดยออกแบบให้ข้อมูลเก่าอ่านได้
- Auth creation กับ SQL provisioning อยู่คนละ transaction แม้มีการลบ Auth user ชดเชยเมื่อ provision ล้มเหลว ยังต้องทดสอบกรณี cleanup ล้มเหลวและ audit สำเร็จบางขั้น Directory แบ่งหน้า Auth users ทีละ 100 แต่ query ข้อมูลประกอบมีข้อจำกัดจำนวนแถว
- ควรปรับ README, ROADMAP และ test plan ให้ทันรุ่นก่อนขยายงาน ไฟล์ UI ขนาดใหญ่ทำให้การเปลี่ยนโมดูลเดียวกระทบส่วนอื่นได้ ให้เพิ่ม regression coverage รอบพฤติกรรมที่จะเปลี่ยนและรอ requirement ก่อนเริ่มพัฒนา

## จุดเริ่มอ่านโค้ดตามงานพัฒนา

ตารางนี้อ้างชื่อฟังก์ชันใน public/index.html ของ tag v2.2.4 ใช้ค้นหาด้วยชื่อได้แม้เลขบรรทัดเปลี่ยน

| งาน | เส้นทางที่ควรอ่าน | พฤติกรรมที่ต้องรักษา |
|---|---|---|
| สวน กิจกรรม และผลผลิต | loadState, migrate, validState → editRecord, collectDetail → persist → renderHistory, renderDashboard | รายการอ้างสวนด้วย gardenId ข้อมูลเก่าที่มีแต่ records ต้องผูกกับสวนเริ่มต้น รายการแต่ละชนิดต้องมี ID ไม่ซ้ำในชุดของตน |
| ลูกค้า รายรับ และเปรียบเทียบสวน | validDelivery → deliveryTotal, deliveryDue → customerStats, financeRows, comparisonRows | รายได้มาจาก deliveries ต้นทุนมาจาก expenses ยอดขายหักส่วนลด ยอดค้างหักยอดชำระ การส่งของที่ยังไม่กำหนดราคาให้ผลเป็น null รายงานเปรียบเทียบนับแยกไว้ |
| ปฏิทินและงานซ้ำ | validTask, completeTask → shiftDate → persist → renderCalendar | ปิดงานที่ pending และสร้างรอบใหม่ในชุดบันทึกเดียว วันรอบใหม่ต้องอยู่หลังวันนี้ การปิดงานไม่สร้าง records ผลผลิตหรือรายได้ |
| การบันทึกและซิงก์ | persist → Cloud.persistData → saveEnv → schedule → sync → writeRemote → acknowledge | persist เปลี่ยน state ในหน่วยความจำหลังบันทึกสำเร็จ การตอบรับของรายการเก่าต้องเก็บ dirty ไว้ถ้าระหว่างนั้นเกิด op ใหม่ |
| บัญชีและ Workspace | login → resolveWorkspace สำหรับการเข้าใช้ ส่วน roleWorkspace → createAccount → Edge Function → suanjai_provision_account สำหรับสร้างบัญชี | ตรวจ UI, Auth, Edge และ SQL แยกกัน สิทธิ์ใน workspace และสิทธิ์จัดการบัญชีระดับระบบเป็นคนละสิทธิ์ |

### เลือกขอบเขตตามประเภทการเปลี่ยนแปลง

- **Bug fix และ minor improvement** เริ่มจากข้อมูลตัวอย่างที่ทำให้เกิดอาการและผลที่ควรได้ เช่น กรณียอดค้างผิด ให้ตรวจ deliveryTotal และ deliveryDue ก่อนแก้หน้ารายงาน แล้วเทียบผลบนหน้าลูกค้า การเงิน และเปรียบเทียบสวนตามความหมายของยอดแต่ละชนิด เพิ่ม regression test ณ จุดที่ให้ผลผิด
- **New feature** ตัดสินใจก่อนว่าค่าที่ต้องการคำนวณจาก state เดิมได้หรือจำเป็นต้องบันทึก หากเพิ่มข้อมูลถาวร ให้ไล่ค่าเริ่มต้น ตัวตรวจข้อมูล การอ่าน backup เก่า การส่งออก/นำกลับ persist และ conflict backup รวมถึง payload เริ่มต้นที่ SQL สร้างให้ Owner ใหม่ หาก feature มีการเขียน ให้ตรวจสิทธิ์ Viewer ทั้งที่ UI และฝั่งฐานข้อมูล
- **Major architecture upgrade** แยกการจัดระเบียบไฟล์ออกจากการเปลี่ยนรูปแบบข้อมูล ขั้นแรกบันทึกพฤติกรรมปัจจุบันด้วย fixture ของ snapshot v6, backup รุ่นเก่า และ pending op แล้วจึงแยกส่วนคำนวณหรือ persistence โดยเทียบผลกับ fixture เดิม หากเปลี่ยนไปใช้ record-level sync ต้องออกแบบ ID การลบ การทำซ้ำคำขอ และการแก้ conflict พร้อมทดสอบการย้ายและกู้คืนบน staging ก่อนเสนอ rollout

**จุดวัดก่อนตัดสินใจเปลี่ยน sync** ฝั่ง browser ใน writeRemote ปฏิเสธ JSON ที่เข้ารหัส UTF-8 เกิน 2,800,000 ไบต์ ส่วน PostgreSQL ตรวจ payload::text ไม่เกิน 3,000,000 ไบต์ ทั้งสองชั้นวัดคนละรูปแบบ ควรเก็บขนาดทั้งสองค่า เวลา sync และอัตรา conflict จากชุดข้อมูลทดสอบที่ใกล้เคียงการใช้งานจริง เพื่อแยกปัญหาขนาดข้อมูลออกจากปัญหาการแก้ไขพร้อมกัน
