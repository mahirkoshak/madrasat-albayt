/**
 * Conversation page of the assistant.
 */
import { SAMPLE_QUESTIONS, askController, conversation, messageHtml } from '../ai/ask.js';
import { aiClient } from '../ai/client.js';

export function renderAsk() {
  return /* HTML */ `<div class="top">
      <div class="in">
        <h1>اسأل دفترك</h1>
        <p style="font-size:17px">اسأل بالكتابة أو بالصوت عن الأرباح والرحلات والسواقين والمستحقات.</p>
      </div>
    </div>
    <div class="in">
      <div id="talk" aria-live="polite">${conversation.map(messageHtml).join('')}</div>
      ${aiClient ? '' : '<p class="note noai" style="margin-top:18px">يعمل المساعد عند فتح البرنامج من حسابك في Claude.</p>'}
      <div id="askq" class="chips" style="margin-top:18px" ${conversation.length ? ' hidden' : ''}>
        ${SAMPLE_QUESTIONS.map((q) => `<button type="button" data-act="askx" data-v="${q}">${q}</button>`).join('')}
      </div>
      <form id="askf">
        <textarea
          id="ask-t"
          rows="2"
          maxlength="600"
          aria-label="سؤالك"
          placeholder="مثال: كم ربحنا من شركة المدار هذا الشهر؟"
        ></textarea>
        <div class="row">
          <button class="go" id="askg" ${askController ? ' hidden' : ''}>اسأل</button
          ><button type="button" id="asks" data-act="askstop" ${askController ? '' : ' hidden'}>إيقاف</button
          ><button type="button" class="micx" id="mic" data-act="mic" aria-pressed="false">تحدّث</button
          >${conversation.length ? '<button type="button" data-act="asknew">محادثة جديدة</button>' : ''}
        </div>
      </form>
      <p class="soft" style="padding-bottom:30px">
        الأرقام يحسبها البرنامج، والمساعد يقرأها ويشرحها، وقد يخطئ في الشرح. تُرسل إلى Claude الأسماء والمبالغ
        اللازمة للجواب فقط، دون أرقام الهويات والجوالات والصور. لا يستطيع تعديل أي شيء.
      </p>
    </div>`;
}
