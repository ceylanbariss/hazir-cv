// Small editor assistants: add an item to a section, integrate confirmed gaps, OCR.
import * as P from '../prompts/tasks.js';
import { runTask } from '../llm/runTask.js';
import { unsupportedNumbers } from './text.js';
import { fixPhrases } from '../lib/phrases.js';

export async function addItem(ctx, input) {
  const out = await runTask(ctx, P.addItem(input));
  if (input.section === 'customNew') {
    return out.type === 'detailed' ? { type: 'detailed', entries: out.entries } : { type: 'simple', items: out.items };
  }
  return out;
}

export async function integrateGaps(ctx, { gaps, notes, lang }) {
  const out = await runTask(ctx, P.integrateGaps({ gaps, notes, lang }));
  const allowed = new Set(gaps);
  const items = [];
  // Kullanıcı seçtiği maddelere sahip olduğunu onayladı: not yazmasa da hepsi eklenir.
  // Yalnızca ilan maddesinde ya da notlarda olmayan sayılar (yıl, yüzde…) kabul edilmez.
  const experienceItem = (gap, v1, v3) => ({ original_gap: gap, targetSection: 'experience', exp_content_v1: v1, exp_content_v3: v3 || v1 });
  for (const it of out.items) {
    if (!allowed.has(it.original_gap) || items.some((i) => i.original_gap === it.original_gap)) continue;
    if (it.targetSection === 'skills' && it.skill_content.trim()) {
      items.push({ original_gap: it.original_gap, targetSection: 'skills', skill_content: it.skill_content.trim().split(/\s+/).slice(0, 3).join(' ') });
    } else if (it.targetSection === 'experience' && it.exp_content_v1.trim()) {
      const source = `${it.original_gap}\n${notes || ''}`;
      if (unsupportedNumbers(source, `${it.exp_content_v1}\n${it.exp_content_v3 || ''}`).length) continue; // aşağıda ilan maddesinin kendisi eklenir
      items.push(experienceItem(it.original_gap, it.exp_content_v1.trim(), (it.exp_content_v3 || '').trim()));
    }
  }
  // Model bir maddeyi atladıysa ya da güvenilmez yazdıysa: seçilen ifadenin kendisini ekle.
  for (const g of gaps) {
    if (items.some((i) => i.original_gap === g)) continue;
    const text = g.trim();
    items.push(text.split(/\s+/).length <= 3 ? { original_gap: g, targetSection: 'skills', skill_content: text } : experienceItem(g, text, text));
  }
  const order = new Map(gaps.map((g, i) => [g, i]));
  items.sort((a, b) => order.get(a.original_gap) - order.get(b.original_gap));
  return { items, skipped: [] };
}

export async function ocr(ctx, { images }) {
  const text = await runTask(ctx, P.ocrJobPosting({ images }));
  return { text: String(text).trim() };
}

/** İlana özel ön yazı. Türkçe metinde tercih edilen ifadeler uygulanır; CV'de olmayan sayılar işaretlenir. */
export async function coverLetter(ctx, input) {
  const out = await runTask(ctx, P.coverLetter(input));
  const tr = input.lang !== 'en';
  const tidy = (t) => {
    let x = String(t || '').replace(/\[[^\]\n]{1,40}\]/g, '').replace(/\s+/g, ' ').trim();
    return tr ? fixPhrases(x) : x;
  };
  const paragraphs = (out.paragraphs || []).map(tidy).filter(Boolean)
    // Model bazen selamlamayı ya da kapanışı da paragraf olarak döndürür; tekrarlanmasın.
    .filter((p) => !/^(merhaba|sayın|dear)\b[^.]{0,60},?$/i.test(p) && !/^(saygılarımla|best regards|sincerely)\b/i.test(p));
  const name = tidy(input.name || out.full_name);
  const greeting = tidy(out.greeting) || (tr ? 'Merhaba,' : 'Dear Hiring Team,');
  const signOff = tr ? 'Saygılarımla,' : 'Best regards,';
  const letter = [greeting, ...paragraphs, name ? `${signOff}\n${name}` : signOff].join('\n\n');
  const unsupported = unsupportedNumbers(`${input.cv}\n${input.jobPosting}`, letter);
  return { subject: tidy(out.subject), letter, usedRequirements: out.used_requirements || [], unsupported };
}
