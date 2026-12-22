/**
 * Short form of a new trip, for owners who do not send quotes: which truck goes where.
 */
import { availableDrivers, driverLabel } from '../domain/drivers.js';
import { isOn } from '../domain/features.js';
import { activeTrip } from '../domain/trips.js';
import { PLACEHOLDER_CUSTOMERS } from '../domain/clients.js';
import { $, fieldHtml, optionsHtml } from '../lib/dom.js';
import { setCurrentView, state } from '../state/store.js';
import { cityField, historyField } from '../ui/fields.js';

/** Trucks that can leave now. */
const freeTrucks = () => state.trucks.filter((t) => !t.shop && !activeTrip(t.id));

export function openTripForm(preset = {}) {
  setCurrentView('trips');
  const trucks = freeTrucks(),
    truck = trucks.find((t) => t.id === preset.truck) || trucks[0],
    paid = isOn('due') || isOn('profit');
  $('#app').innerHTML = /* HTML */ `<div class="in">
    <section class="sec">
      <h1>رحلة جديدة</h1>
      ${
        truck
          ? /* HTML */ `<form id="tf">
              <div class="grid" style="margin-top:14px;align-items:end">
                <label
                  >الشاحنة<select id="f-truck">
                    ${optionsHtml(
                      trucks.map((t) => [t.id, `${t.name}، في ${t.city}`]),
                      truck.id,
                    )}
                  </select></label
                >${cityField('f-from', 'من', preset.from || truck.city, 'required')}${cityField('f-to', 'إلى', preset.to || '', 'required')}
                ${
                  isOn('drivers')
                    ? /* HTML */ `<label
                        >السواق<select id="f-driver">
                          ${optionsHtml(
                            [
                              ['', 'لم يُحدَّد'],
                              ...availableDrivers(truck).map((d) => [d.id, driverLabel(d, truck)]),
                            ],
                            truck.driver || preset.driver,
                          )}
                        </select></label
                      >`
                    : ''
                }<label
                  >وضعها الآن<select id="f-now">
                    <option value="transit">خرجت محمّلة</option>
                    <option value="assigned">لم تحمّل بعد</option>
                  </select></label
                >
                ${
                  paid
                    ? historyField(
                        'f-customer',
                        'العميل',
                        'customer',
                        PLACEHOLDER_CUSTOMERS.includes(preset.customer) ? '' : preset.customer || '',
                        'عميل جديد',
                        PLACEHOLDER_CUSTOMERS,
                      ) +
                      fieldHtml(
                        'f-price',
                        'السعر دون ضريبة',
                        preset.price || '',
                        'inputmode="decimal" required',
                      )
                    : ''
                }<label>موعد الوصول (اختياري)<input type="date" id="f-eta" /></label
                >${fieldHtml('f-cargo', 'البضاعة (اختياري)', preset.cargo || '', 'maxlength="80" autocomplete="off"')}
              </div>
              <div class="row savebar">
                <button class="go">حفظ الرحلة</button><button type="button" data-act="back">إلغاء</button>
              </div>
            </form>`
          : '<p style="margin-top:12px">كل الشاحنات في رحلات أو في الورشة.</p><button style="margin-top:12px" data-act="back">رجوع</button>'
      }
    </section>
  </div>`;
  scrollTo(0, 0);
}
