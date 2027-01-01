// src/modules/clinic/doctorName.js
// الاسم في حساب الطبيب قد يبدأ باللقب، فلا يُكرر
export const withDoctorTitle = (fullName) => {
  const name = String(fullName || '').trim()
  return !name || /^(د\.|د\/|د\s|دكتور)/.test(name) ? name : `د. ${name}`
}
