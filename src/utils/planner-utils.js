import { DateUtils } from './date-utils.js';
import { Utils } from './utils.js';

const DEFAULT_PLAN_NAME = 'Results';
const INVALID_USER_JSON_WARNING = 'Could not parse saved user settings for the plan name.';
const INVALID_PLAN_NAME_WARNING = 'Saved user settings contain an invalid plan name.';

export function PlannerUtils() {
  const affectedConfig = {
    target_total: {
      amount: 'event_amount',
    },
    target_total_balance: {
      amount: 'event_amount',
    },
    target_property_own: {
      property: 'event_property',
    },
    cash_payment: {
      account: 'event_account_from',
      amount: 'event_amount',
    },
    cash_receipt: {
      account: 'event_account_to',
      amount: 'event_amount',
    },
    cash_transfer: {
      account: 'event_account_to',
      account_from: 'event_account_from',
      amount: 'event_amount',
    },
    change_save_rate: {
      account: 'event_account_to',
      amount: 'event_amount',
    },
    start_payment_plan: {
      account: 'event_account_from',
      amount: 'event_amount',
    },
    stop_payment_plan: {
      account: 'event_account_from',
      amount: 'event_amount',
    },
    remortgage: {
      property: 'event_property',
    },
    overpayment: {
      account: 'event_account_from',
      property: 'event_property',
      amount: 'event_amount',
    },
    overpayment_plan: {
      account: 'event_account_from',
      property: 'event_property',
      amount: 'event_amount',
    },
    settle_mortgage: {
      account: 'event_account_from',
      property: 'event_property',
    },
    revalue_property: {
      property: 'event_property',
      amount: 'event_amount',
    },
    sell_property: {
      account: 'event_account_to',
      property: 'event_property',
    },
    buy_property: {
      account: 'event_account_from',
      property: 'event_property',
    },
    let_property: {
      account: 'event_account_to',
      property: 'event_property',
      amount: 'event_amount',
    },
    let_property_stop: {
      account: 'event_account_to',
      property: 'event_property',
    },
  };

  const plannerUtils = {
    currency: '£',

    deleteStorageItem: function (key) {
      if (localStorage.getItem(key)) {
        localStorage.removeItem(key);
      }
    },

    cleanStorage: function () {
      const items = { ...localStorage };
      for (let key in items) {
        if (!key.startsWith('cfg_')) {
          if (!key.startsWith('tool_')) {
            if (!key.startsWith('sortOrder')) {
              localStorage.removeItem(key);
            }
          }
        }
      }
    },

    closeContextHelp: function () {
      const panel = document.getElementById('context_help_panel');
      if (panel) panel.style.display = 'none';
    },

    getStorageUsage: function () {
      let size = 0;
      const items = { ...localStorage };
      for (let key in items) {
        const txt = items[key];
        size += txt.length;
      }
      return size;
    },

    exportHtml: function () {
      let html = document.querySelector('#results').innerHTML;

      const el = document.createElement('html');
      el.innerHTML = html;

      html = '<style>th {text-align: left; white-space: nowrap;} </style>' + el.innerHTML;

      let h = window.innerHeight - 150;
      const w = window.innerWidth - 120;

      const win = window.open(
        '',
        'Results',
        'toolbar=no,location=no,directories=no,status=no,menubar=no,scrollbars=yes,resizable=yes,width=' +
          w +
          ',height=' +
          h +
          ',top=140,left=80',
      );
      win.document.body.innerHTML = html;
    },

    viewDetails: function () {
      const table = document.getElementById('results');
      table.querySelectorAll('tr.detail').forEach(function (elem) {
        elem.classList.remove('detail');
        elem.classList.add('detail_show');
      });
    },

    setDataVal: function (data, id) {
      if (document.querySelector('#' + id)) {
        document.querySelector('#' + id).value = PlannerUtils().currency + Utils().formatNumber(data[id]);
      } else {
        console.warn('setDataVal could not select element id=' + id);
      }
    },

    setDataValEx: function (id, val) {
      const el = document.querySelector('#' + id);
      if (el) {
        const currency = el.dataset.prefix === 'currency' ? PlannerUtils().currency : '';
        document.querySelector('#' + id).value = currency + val;
      }
    },

    setDataValNew: function (key, id, val) {
      const selector = '#form1 input[data-key=' + key + '][data-id=' + id + ']';
      const el = document.querySelector(selector);
      if (el) {
        const currency = el.dataset.prefix === 'currency' ? PlannerUtils().currency : '';
        el.value = currency + val;
      } else {
        console.warn('setDataValNew could not select element key=' + key + ', id=' + id + ', val=' + val);
      }
    },

    setStatusText: function (txt) {
      const status = document.getElementById('statusbar');
      const isFailure = typeof txt === 'string' && txt.startsWith('Failed:');
      status.innerHTML = txt;
      status.setAttribute('role', isFailure ? 'alert' : 'status');
      status.setAttribute('aria-live', isFailure ? 'assertive' : 'polite');
    },

    getStatusText: function () {
      return document.getElementById('statusbar').innerHTML;
    },

    getPlanName: function () {
      const storedUser = localStorage.getItem('user');
      if (storedUser === null) {
        return DEFAULT_PLAN_NAME;
      }

      let user;
      try {
        user = JSON.parse(storedUser);
      } catch (error) {
        console.warn(INVALID_USER_JSON_WARNING, error);
        return DEFAULT_PLAN_NAME;
      }

      if (!user || typeof user !== 'object' || Array.isArray(user)) {
        console.warn(INVALID_PLAN_NAME_WARNING);
        return DEFAULT_PLAN_NAME;
      }

      if (user.scenario_name === undefined || user.scenario_name === null || user.scenario_name === '') {
        return DEFAULT_PLAN_NAME;
      }
      if (typeof user.scenario_name !== 'string') {
        console.warn(INVALID_PLAN_NAME_WARNING);
        return DEFAULT_PLAN_NAME;
      }
      return user.scenario_name;
    },

    getEventName: function (event) {
      let evt_desc = event.event_name ? event.event_name : event.event_type_name;
      evt_desc += ' ' + event.event_desc;
      evt_desc = evt_desc.trim();
      return evt_desc;
    },

    getEventWithDesc: function (event, accs, props, idKey) {
      if (event.event_type === '') return event;
      event.event_type_name = Utils().toTitleCase(event.event_type.replace(/_/g, ' '));
      event.event_desc = '';

      const amount = PlannerUtils().getAffected(event, 'amount');
      if (amount !== '') {
        event.event_desc = PlannerUtils().currency + amount;
      }

      if (accs !== null) {
        const account_id = PlannerUtils().getAffected(event, 'account');
        const property_id = PlannerUtils().getAffected(event, 'property');
        const account_id_from = PlannerUtils().getAffected(event, 'account_from');

        const accObj = Utils().findObjectWithKey(accs, idKey, account_id);
        const propObj = Utils().findObjectWithKey(props, idKey, property_id);

        let item_name = '';
        if (property_id !== '') {
          item_name = PlannerUtils().getItemName(propObj);
        } else if (account_id !== '') {
          item_name = PlannerUtils().getItemName(accObj);
          if (event.event_type === 'cash_transfer') {
            if (account_id_from !== '') {
              if (account_id_from === 'All') {
                item_name = 'All to ' + item_name;
              } else {
                const accObjFrom = Utils().findObjectWithKey(accs, idKey, account_id_from);
                item_name = PlannerUtils().getItemName(accObjFrom) + ' to ' + item_name;
              }

              if (event.event_transfer_type === 'keep') {
                item_name += ' Keep';
              }
            }
          }
        } else {
          return event;
        }

        event.event_desc = item_name + ' ' + event.event_desc;
      }

      return event;
    },

    getAffected: function (event, mode) {
      const config = affectedConfig[event.event_type];
      if (!config) return '';

      const account = event[config.account] || '';
      const account_from = config.account_from ? event[config.account_from] : '';
      const property = config.property ? event[config.property] : '';

      if (mode === 'account') return account;
      if (mode === 'account_from') return account_from;
      if (mode === 'property') return property;
      if (mode === 'amount') {
        const amount = config.amount ? event[config.amount] : event.event_amount;
        if (typeof amount !== 'string' && typeof amount !== 'number') return '';
        if (typeof amount === 'number' && !Number.isFinite(amount)) return '';
        if (typeof amount === 'string' && amount.trim() === '') return '';
        return Utils().formatNumber(amount);
      }
      return '';
    },

    loadEventData: function (insertStopPlan) {
      const eventData = [];

      const advData = JSON.parse(localStorage.getItem('advanced'));
      if (localStorage.getItem('advanced')) {
        const evtData = advData.events;
        for (let j in evtData) {
          const evt = evtData[j];
          let event = JSON.parse(localStorage.getItem('event' + evt));

          if (event) {
            event.event_date_locale = DateUtils().formatDateLocale(new Date(event.event_date));
            event.complete = false;
            eventData.push(event);

            if (event.event_type === 'start_payment_plan') {
              if (insertStopPlan) {
                // insert new event
                const stop_event = { ...event };
                stop_event.event_num = 0 - eventData.length;
                stop_event.event_type = 'stop_payment_plan';

                stop_event.event_type_name = Utils().toTitleCase(stop_event.event_type.replace(/_/g, ' '));

                const dt = DateUtils().parseYMD(stop_event.event_date);
                let dt_stop = DateUtils().monthsFromDate(dt, stop_event.num_months);
                dt_stop = DateUtils().formatDateForInput(DateUtils().parseDMY(dt_stop));
                stop_event.event_date = dt_stop;
                stop_event.event_date_locale = DateUtils().formatDateLocale(new Date(stop_event.event_date));

                eventData.push(stop_event);
              }
            }
          } else if (parseInt(evt) > -1) {
            console.warn('Could not load event ' + evt);
          }
        }

        // sort based on date
        eventData.sort(function (a, b) {
          return new Date(a.event_date) - new Date(b.event_date);
        });

        // create a new sorted array of ids
        let sorted = eventData.map(({ event_num }) => event_num);
        advData.events = sorted;
        localStorage.setItem('advanced', JSON.stringify(advData));
      }

      return eventData;
    },

    getLoanRates: function (obj) {
      if (obj.interest_rate) {
        obj.interest_year = parseInt((obj.loan_amount * obj.interest_rate) / 100);
        obj.repayment_month = parseInt(obj.monthly_payment - obj.interest_year / 12);
        obj.interest_month = parseInt(obj.interest_year / 12);
        obj.repayment_year = parseInt(obj.repayment_month * 12);
      }
      return obj;
    },

    saveConfigItem: function (jsonData, ary, key) {
      for (let m in ary) {
        const i = ary[m];
        const data = jsonData[key + i];

        if (!data) {
          console.warn('saveConfigItem: ' + key + ' ' + i + ' not found in jsondata');
          PlannerUtils().deleteStorageItem(key + i);
        } else {
          localStorage.setItem(key + i, JSON.stringify(data));
        }
      }
    },

    appendConfigItem: function (ary, key, jsonData) {
      for (let m in ary) {
        const i = ary[m];
        const data = JSON.parse(localStorage.getItem(key + i));
        jsonData[key + i] = data;
      }
      return jsonData;
    },

    // Barclays/Account 2
    getItemName: function (item) {
      let val = '';
      if (!item) item = {};
      if (!item.type) item.type = 'event';

      switch (item.type) {
        case 'account':
          val = item.account_name;
          break;
        case 'loan':
          val = item.loan_name;
          break;
        case 'property':
          val = item.property_name;
          break;
        case 'event':
          val = item.name;
          break;
        default:
          break;
      }
      if (!val) {
        val = Utils().toTitleCase(item.type) + ' ' + item.num;
      }

      return val;
    },

    // Barclays, Account 2, 1 loan, 1 property
    createNamesDesc: function (obj, items, key, desc, nameKey) {
      let result = '';
      const ary = [];

      let haveNames = false;
      for (let j in items) {
        const id = items[j];
        const item = obj[key + id];
        let val = '';
        if (item[nameKey]) {
          val = item[nameKey];
          haveNames = true;
          ary.push(val);
        }
      }

      if (haveNames) {
        for (let k in items) {
          const i = items[k];
          const itm = obj[key + i];
          let v = '';
          if (!itm[nameKey]) {
            v = Utils().toTitleCase(key) + ' ' + i;
            ary.push(v);
          }
        }
      }

      if (haveNames) {
        result = ary.join(', ');
      } else if (items.length > 0) {
        result = items.length + ' ';
        result += items.length > 1 ? desc : key;
      }

      return result;
    },

    createNamesList: function (items, key) {
      const list = [];

      for (const element of items) {
        const n = element;
        const item = JSON.parse(localStorage.getItem(key + n));
        if (item) {
          item.type = key;
          item.num = n;
          const data = localStorage.getItem(key + n);
          if (data) {
            const property = JSON.parse(data);
            const obj = {
              id: n,
              name: PlannerUtils().getItemName(item),
              enabled: property.enabled,
            };

            list[list.length] = obj;
          }
        }
      }

      return list;
    },

    addWarning: function (id, msg) {
      const msgElem = document.getElementById(id);
      msgElem.setAttribute('role', 'alert');
      msgElem.setAttribute('aria-live', 'assertive');
      msgElem.innerHTML = msg;
      msgElem.classList.remove('hide');
      return false;
    },

    clearWarnings: function () {
      const msgs = document.querySelectorAll('.error_message:not([data-react-managed="true"])');
      msgs.forEach(function (msg) {
        msg.innerHTML = '';
        msg.classList.add('hide');
      });
    },
  };

  return plannerUtils;
}
