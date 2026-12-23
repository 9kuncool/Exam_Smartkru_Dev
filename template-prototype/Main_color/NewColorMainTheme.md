สีน้ำเงินหลัก (Header ด้านบน และปุ่ม "บันทึกข้อมูล"): #0070F2 (rgb(0, 112, 242))
สีเหลือง (พื้นหลังโลโก้ SmartKru): #FFE000 (rgb(255, 224, 0))
สีขาว (การ์ดฟอร์ม และตัวอักษรบนพื้นสีน้ำเงิน): #FFFFFF (rgb(255, 255, 255))
สีพื้นหลังด้านล่าง (ฟ้าอ่อนอมเทา): #EEF5FA – #EFF5FA (rgb(238, 245, 250) – rgb(239, 245, 250))

(ทั้ง Header และปุ่มใช้สีน้ำเงินเดียวกันคือ #0070F2 แบบสีเรียบ ไม่ใช่ไล่เฉด)

---

# แผนการเปลี่ยนธีมสีหลักของแอป (SmartKru Blue Theme)

อ้างอิงจาก `template-prototype/Main_color/NewColorMainTheme.md` และภาพต้นแบบฝั่งครู `1.png`–`8.png`

## 1. ชุดสีเป้าหมาย

### สีแบรนด์และโครงสร้างหลัก
| บทบาท | Token แนะนำ | ค่าสี | แหล่งอ้างอิง |
|---|---|---|---|
| สีหลัก (Header, ปุ่มหลัก, แท็บ Active, ไอคอน action) | `primary` | `#0070F2` | `NewColorMainTheme.md`, `1.png`–`8.png` |
| สีแบรนด์เน้น (โลโก้ / กรอบวันหรือการ์ดที่เลือก) | `accentYellow` | `#FFE000` | `NewColorMainTheme.md`, `1.png` |
| พื้นหลังหน้าจอ | `background` | `#EEF5FA` | `NewColorMainTheme.md` (`#EEF5FA`–`#EFF5FA`) |
| พื้นหลังการ์ด / Modal / Input / ข้อความบนปุ่มน้ำเงิน | `white` / `surface` | `#FFFFFF` | `1.png`–`8.png` |
| ไฮไลต์ฟ้าอ่อน (เมนู Active, กรอบไอคอน) | `primarySoft` | `#E1F4FF` | `2.png`, `5.png`, `6.png` |
| พื้นหลังกล่องข้อมูลย่อยภายในการ์ด | `surfaceTint` | `#F0F9FF` | `6.png` |

### สีสถานะ (Semantic)
| บทบาท | Token แนะนำ | ค่าสี | แหล่งอ้างอิง |
|---|---|---|---|
| สำเร็จ / อนุมัติแล้ว | `success` | `#4CAF50` (เข้ม: `#2E7D32`) | `1.png`, `6.png` |
| รอดำเนินการ / เตือน | `warning` | `#FF9800` | `1.png`, `6.png` |
| ผิดพลาด / ลบ / Validation error | `danger` | `#EF5350` | `4.png`, `6.png` |
| พื้นปุ่ม Disabled | `disabledBg` | `#EBEBEB` | `4.png` |
| ข้อความหลัก / รอง | `textPrimary` / `textSecondary` | `#111827` / `#6B7280` | เทียบตามต้นแบบ |
| เส้นขอบการ์ด / input / divider | `border` | `#E5E7EB` | เทียบตามต้นแบบ |
| ฉากหลัง Modal | `modalBackdrop` | `rgba(17, 24, 39, 0.45)` | แทนสีดำอมม่วงเดิม |

---

## 2. รูปแบบ Component สำคัญจาก `1.png`–`8.png`
- **การ์ด & รายการ:** พื้นสีขาว `#FFFFFF` + เงาอ่อน + เส้นขอบบาง `#E5E7EB` (กล่องย่อยด้านในใช้ `#F0F9FF`)
- **แท็บด้านบน (`3.png`):** แท็บ Active พื้นขาว ตัวอักษรและเส้นขอบล่างสี `#0070F2` / แท็บ Inactive พื้นขาว ขอบเทาอ่อน ตัวอักษรสีเข้ม
- **ปุ่มรองแบบ Outline (`3.png`, `6.png`, `7.png`):** พื้นขาว `#FFFFFF` ขอบเทาอ่อน ข้อความและไอคอนสี `#0070F2`
- **ปุ่ม Disabled (`4.png`):** พื้น `#EBEBEB` ข้อความสีเทาอ่อน
- **Validation Error (`4.png`):** ขอบ input และข้อความแจ้งเตือนสี `#EF5350`

---

## 3. ข้อควรระวังด้าน Contrast
ในโค้ดปัจจุบัน `ClassroomColors.surface` (`#CB6CE6`) ถูกใช้ปนกัน 2 บทบาท:
1. พื้นหลัง **ปุ่มหลัก / แท็บนำทาง** (วางตัวอักษรสีขาว)
2. พื้นหลัง **การ์ด / แถวตาราง / กรอบ input**

หากเปลี่ยน `surface` เป็น `#FFFFFF` ตรง ๆ ข้อความบนปุ่มจะกลายเป็นขาวบนขาว (มองไม่เห็น) จึงควรแยก Token บทบาทให้ชัดเจน เช่น `primary` = `#0070F2`, `surface` = `#FFFFFF`, `primarySoft` = `#E1F4FF`

---

## 4. ขั้นตอนการแก้ไขตามไฟล์

### 4.1 ไฟล์ Token สีกลาง
- [ ] `src/styles/classroom/colors.ts` — ปรับ `ClassroomColors` ให้ครบทั้ง `primary`, `accentYellow`, `primarySoft`, `surfaceTint`, `background`, `surface`, `border`, `success`, `warning`, `danger`, `disabledBg`, `textPrimary`, `textSecondary`, `modalBackdrop`
- [ ] `src/styles/exam/colors.ts` — ปรับสีเฉพาะหน้าสอบ:
  - `choiceActive`: `#0070F2` (หรือ `#4CAF50` หากต้องการสื่อความหมายคำตอบที่ถูก)
  - `choiceIdle`: `#E1F4FF` หรือ `#F0F9FF`
  - `disabledBg`: `#EBEBEB`
  - `disabledText`: `#6B7280`
- [ ] `src/styles/student/colors.ts` — เปลี่ยน `scoreCardBorder` จาก `#8B5CFF` เป็น `#0070F2` (หรือ `#E5E7EB`)

### 4.2 สีที่ Hardcode อยู่นอก `colors.ts`
- [ ] `src/styles/classroom/form.styles.ts`
  - บรรทัด 295: `#EFE3F5` → `border`
  - บรรทัด 302: `#F6EFFA` → `surfaceTint`
  - บรรทัด 384 (`checkboxChecked`): `#E9BDF8` → `primarySoft` (หรือ `primary`)
- [ ] `src/styles/exam/form.styles.ts`
  - บรรทัด 428 (`modalCustomError`): `#C62828` → `danger`

### 4.3 อัปเดต Styles ทุกหน้า
- [ ] โครงหลัก & นำทาง: `src/styles/main/shell.styles.ts`, `src/styles/classroom/top-nav.styles.ts`
- [ ] ห้องเรียน: `src/styles/classroom/list.styles.ts`, `form.styles.ts`, `detail.styles.ts`
- [ ] ห้องสอบ: `src/styles/exam/list.styles.ts`, `form.styles.ts`, `detail.styles.ts`, `scores.styles.ts`, `scan.styles.ts`, `date-picker.styles.ts`, `time-picker.styles.ts`
- [ ] นักเรียน: `src/styles/student/list.styles.ts`, `form.styles.ts`, `detail.styles.ts`

### 4.4 Config เสริม (Optional)
- [ ] `src/constants/theme.ts` — อัปเดต `Colors.light` ให้สอดคล้องกับ `#EEF5FA` / `#0070F2`
- [ ] `app.json` — อัปเดต `expo-splash-screen` (`#208AEF` → `#0070F2`) และ `adaptiveIcon.backgroundColor` (`#E6F4FE` → `#EEF5FA`)

---

## 5. การตรวจสอบหลังแก้ไข
- [ ] รัน `npx expo lint`
- [ ] รัน `npx tsc --noEmit`
- [ ] ตรวจสอบ UI และ Contrast ทุกหน้าหลัก: ห้องเรียน, ห้องสอบ, คะแนนสอบ, สแกนกระดาษคำตอบ, นักเรียน และ Modal ต่าง ๆ

---

## 6. การตัดสินใจก่อนเริ่มลงมือแก้โค้ด
- [ ] สี `choiceActive` (ตัวเลือกข้อสอบที่ถูก): ใช้ `#0070F2`, `#4CAF50` หรือคง `#2CE5E5`
- [ ] อัปเดตสี Splash Screen / Adaptive Icon ใน `app.json` ด้วยหรือไม่

---

# แผนการเปลี่ยนธีมสีหลักของแอป (SmartKru Blue Theme)

อ้างอิงจาก `template-prototype/Main_color/NewColorMainTheme.md` และภาพต้นแบบฝั่งครู `1.png`–`8.png`

## 1. ชุดสีเป้าหมาย

### สีแบรนด์และโครงสร้างหลัก
| บทบาท | Token แนะนำ | ค่าสี | แหล่งอ้างอิง |
|---|---|---|---|
| สีหลัก (Header, ปุ่มหลัก, แท็บ Active, ไอคอน action) | `primary` | `#0070F2` | `NewColorMainTheme.md`, `1.png`–`8.png` |
| สีแบรนด์เน้น (โลโก้ / กรอบวันหรือการ์ดที่เลือก) | `accentYellow` | `#FFE000` | `NewColorMainTheme.md`, `1.png` |
| พื้นหลังหน้าจอ | `background` | `#EEF5FA` | `NewColorMainTheme.md` (`#EEF5FA`–`#EFF5FA`) |
| พื้นหลังการ์ด / Modal / Input / ข้อความบนปุ่มน้ำเงิน | `white` / `surface` | `#FFFFFF` | `1.png`–`8.png` |
| ไฮไลต์ฟ้าอ่อน (เมนู Active, กรอบไอคอน) | `primarySoft` | `#E1F4FF` | `2.png`, `5.png`, `6.png` |
| พื้นหลังกล่องข้อมูลย่อยภายในการ์ด | `surfaceTint` | `#F0F9FF` | `6.png` |

### สีสถานะ (Semantic)
| บทบาท | Token แนะนำ | ค่าสี | แหล่งอ้างอิง |
|---|---|---|---|
| สำเร็จ / อนุมัติแล้ว | `success` | `#4CAF50` (เข้ม: `#2E7D32`) | `1.png`, `6.png` |
| รอดำเนินการ / เตือน | `warning` | `#FF9800` | `1.png`, `6.png` |
| ผิดพลาด / ลบ / Validation error | `danger` | `#EF5350` | `4.png`, `6.png` |
| พื้นปุ่ม Disabled | `disabledBg` | `#EBEBEB` | `4.png` |
| ข้อความหลัก / รอง | `textPrimary` / `textSecondary` | `#111827` / `#6B7280` | เทียบตามต้นแบบ |
| เส้นขอบการ์ด / input / divider | `border` | `#E5E7EB` | เทียบตามต้นแบบ |
| ฉากหลัง Modal | `modalBackdrop` | `rgba(17, 24, 39, 0.45)` | แทนสีดำอมม่วงเดิม |

---

## 2. รูปแบบ Component สำคัญจาก `1.png`–`8.png`
- **การ์ด & รายการ:** พื้นสีขาว `#FFFFFF` + เงาอ่อน + เส้นขอบบาง `#E5E7EB` (กล่องย่อยด้านในใช้ `#F0F9FF`)
- **แท็บด้านบน (`3.png`):** แท็บ Active พื้นขาว ตัวอักษรและเส้นขอบล่างสี `#0070F2` / แท็บ Inactive พื้นขาว ขอบเทาอ่อน ตัวอักษรสีเข้ม
- **ปุ่มรองแบบ Outline (`3.png`, `6.png`, `7.png`):** พื้นขาว `#FFFFFF` ขอบเทาอ่อน ข้อความและไอคอนสี `#0070F2`
- **ปุ่ม Disabled (`4.png`):** พื้น `#EBEBEB` ข้อความสีเทาอ่อน
- **Validation Error (`4.png`):** ขอบ input และข้อความแจ้งเตือนสี `#EF5350`

---

## 3. ข้อควรระวังด้าน Contrast
ในโค้ดปัจจุบัน `ClassroomColors.surface` (`#CB6CE6`) ถูกใช้ปนกัน 2 บทบาท:
1. พื้นหลัง **ปุ่มหลัก / แท็บนำทาง** (วางตัวอักษรสีขาว)
2. พื้นหลัง **การ์ด / แถวตาราง / กรอบ input**

หากเปลี่ยน `surface` เป็น `#FFFFFF` ตรง ๆ ข้อความบนปุ่มจะกลายเป็นขาวบนขาว (มองไม่เห็น) จึงควรแยก Token บทบาทให้ชัดเจน เช่น `primary` = `#0070F2`, `surface` = `#FFFFFF`, `primarySoft` = `#E1F4FF`

---

## 4. ขั้นตอนการแก้ไขตามไฟล์

### 4.1 ไฟล์ Token สีกลาง
- [ ] `src/styles/classroom/colors.ts` — ปรับ `ClassroomColors` ให้ครบทั้ง `primary`, `accentYellow`, `primarySoft`, `surfaceTint`, `background`, `surface`, `border`, `success`, `warning`, `danger`, `disabledBg`, `textPrimary`, `textSecondary`, `modalBackdrop`
- [ ] `src/styles/exam/colors.ts` — ปรับสีเฉพาะหน้าสอบ:
  - `choiceActive`: `#0070F2` (หรือ `#4CAF50` หากต้องการสื่อความหมายคำตอบที่ถูก)
  - `choiceIdle`: `#E1F4FF` หรือ `#F0F9FF`
  - `disabledBg`: `#EBEBEB`
  - `disabledText`: `#6B7280`
- [ ] `src/styles/student/colors.ts` — เปลี่ยน `scoreCardBorder` จาก `#8B5CFF` เป็น `#0070F2` (หรือ `#E5E7EB`)

### 4.2 สีที่ Hardcode อยู่นอก `colors.ts`
- [ ] `src/styles/classroom/form.styles.ts`
  - บรรทัด 295: `#EFE3F5` → `border`
  - บรรทัด 302: `#F6EFFA` → `surfaceTint`
  - บรรทัด 384 (`checkboxChecked`): `#E9BDF8` → `primarySoft` (หรือ `primary`)
- [ ] `src/styles/exam/form.styles.ts`
  - บรรทัด 428 (`modalCustomError`): `#C62828` → `danger`

### 4.3 อัปเดต Styles ทุกหน้า
- [ ] โครงหลัก & นำทาง: `src/styles/main/shell.styles.ts`, `src/styles/classroom/top-nav.styles.ts`
- [ ] ห้องเรียน: `src/styles/classroom/list.styles.ts`, `form.styles.ts`, `detail.styles.ts`
- [ ] ห้องสอบ: `src/styles/exam/list.styles.ts`, `form.styles.ts`, `detail.styles.ts`, `scores.styles.ts`, `scan.styles.ts`, `date-picker.styles.ts`, `time-picker.styles.ts`
- [ ] นักเรียน: `src/styles/student/list.styles.ts`, `form.styles.ts`, `detail.styles.ts`

### 4.4 Config เสริม (Optional)
- [ ] `src/constants/theme.ts` — อัปเดต `Colors.light` ให้สอดคล้องกับ `#EEF5FA` / `#0070F2`
- [ ] `app.json` — อัปเดต `expo-splash-screen` (`#208AEF` → `#0070F2`) และ `adaptiveIcon.backgroundColor` (`#E6F4FE` → `#EEF5FA`)

---

## 5. การตรวจสอบหลังแก้ไข
- [ ] รัน `npx expo lint`
- [ ] รัน `npx tsc --noEmit`
- [ ] ตรวจสอบ UI และ Contrast ทุกหน้าหลัก: ห้องเรียน, ห้องสอบ, คะแนนสอบ, สแกนกระดาษคำตอบ, นักเรียน และ Modal ต่าง ๆ

---

## 6. การตัดสินใจก่อนเริ่มลงมือแก้โค้ด
- [ ] สี `choiceActive` (ตัวเลือกข้อสอบที่ถูก): ใช้ `#0070F2`, `#4CAF50` หรือคง `#2CE5E5`
- [ ] อัปเดตสี Splash Screen / Adaptive Icon ใน `app.json` ด้วยหรือไม่
