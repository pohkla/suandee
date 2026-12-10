# SuanJai V2.2 — Production

เอกสารหลักสำหรับการติดตั้งและ Deploy อยู่ที่ `README-V2.2-PRODUCTION.md`

ชุดนี้ใช้ชื่อ Database object เป็น `suanjai_*` และรองรับ Production Database ที่ได้เปลี่ยนชื่อ `suandee_workspaces` เป็น `suanjai_workspaces` แล้ว

ข้อสำคัญ:
- ห้ามสร้าง Workspace table ซ้ำ
- ห้ามลบหรือสร้าง Auth Owner ใหม่
- ต้องสำรองข้อมูลก่อนรัน Migration
- ต้องปิด Public Signups ใน Supabase Auth สำหรับ Private Membership
- ห้ามนำ Service Role Key ไปไว้ใน Frontend

ให้ดำเนินการตามลำดับใน README-V2.2-PRODUCTION.md เท่านั้น
