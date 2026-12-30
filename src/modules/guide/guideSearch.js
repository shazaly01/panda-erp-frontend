// src/modules/guide/guideSearch.js

// كلمات يبدأ بها السؤال ولا تحدد الموضوع
const FILLER_WORDS =
  'كيف كيفية ازاي طريقة اعمل اعملها عايز عاوز داير اريد ابغى ممكن شنو ايش ما هو هي هل في من على الى عن مع او'

const toWords = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '') // التشكيل والتطويل
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((word) => word.replace(/^(?:[وبكف]?ال|لل)(?=.{3})/, ''))

const fillers = new Set(toWords(FILLER_WORDS))

// «عهد» تطابق «عهدة»، و«عهدته» تطابق «عهد»
const isSameWord = (word, term) =>
  word.includes(term) || (word.length >= 3 && term.startsWith(word))

const fieldsOf = (entry) => [
  { weight: 5, words: toWords(entry.title) },
  { weight: 3, words: toWords(entry.keywords?.join(' ')) },
  { weight: 1, words: toWords(entry.extraText) },
]

/**
 * الشروحات والدورات التي تطابق أكبر عدد من كلمات البحث، والأقرب أولاً.
 * لا يُشترط تطابق كل الكلمات لأن الناس تبحث بجملة، لكن يُشترط نصفها على الأقل
 */
export function searchGuide(entries, query) {
  const terms = [...new Set(toWords(query))].filter((term) => !fillers.has(term))
  if (terms.length === 0) return entries

  const ranked = entries.map((entry) => {
    const fields = fieldsOf(entry)
    const scores = terms.map((term) =>
      Math.max(
        ...fields.map(({ weight, words }) =>
          words.some((word) => isSameWord(word, term)) ? weight : 0,
        ),
      ),
    )
    return {
      entry,
      matched: scores.filter(Boolean).length,
      score: scores.reduce((total, score) => total + score, 0),
    }
  })

  const best = Math.max(0, ...ranked.map((row) => row.matched))
  if (best < terms.length / 2) return []

  return ranked
    .filter((row) => row.matched === best)
    .sort((a, b) => b.score - a.score)
    .map((row) => row.entry)
}
