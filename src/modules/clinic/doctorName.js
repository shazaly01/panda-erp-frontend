// src/modules/clinic/doctorName.js
// الاسم في حساب الطبيب قد يبدأ باللقب، فلا يُكرر
export const withDoctorTitle = (fullName) => {
  const name = String(fullName || '').trim()
  return !name || /^(د\.|د\/|د\s|دكتور)/.test(name) ? name : `د. ${name}`
}

// أول حرف من الاسم دون اللقب، يظهر مكان الصورة
export const doctorInitial = (fullName) =>
  String(fullName || '')
    .trim()
    .replace(/^(دكتورة|دكتور|د\.|د\/|د\s)\s*/, '')
    .charAt(0) || 'ط'
