export function Utils() {
  const utils = {
    formatNumber: function (n) {
      if (!n) {
        return '0';
      }
      n = n.toString();

      if (n.length > 1 && n.toLowerCase().endsWith('k')) {
        n = n.replace(/k/gi, ',000');
        return n;
      }

      let digits = n.replace(/[^0-9-]/g, '');
      if (isNaN(digits)) return '0';

      const numeric = parseInt(digits);
      digits = numeric.toString();

      const ret = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return ret;
    },

    formatBytes: function (bytes, decimals = 0) {
      const sizes = ['bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
      if (bytes === 0) return '0 ' + sizes[0];

      const k = 1024;
      const dm = decimals < 0 ? 0 : decimals;
      const i = Math.floor(Math.log(bytes) / Math.log(k));

      return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    },

    toTitleCase: function (str) {
      if (!str) return '';

      return str.replace(/\w\S*/g, function (txt) {
        return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();
      });
    },

    capitalize: function (str) {
      if (!str) return '';
      return str.charAt(0).toUpperCase() + str.slice(1);
    },

    parseNumber: function (str) {
      if (str === '' || str === null || typeof str === 'undefined') {
        return 0;
      } else {
        if (typeof str === 'string') {
          str = str.replace(/[^0-9-]/g, '');
        }
        return parseInt(str);
      }
    },

    removeNumericKey: function (ary, key) {
      const index = ary.indexOf(parseInt(key));
      if (index > -1) {
        ary.splice(index, 1);
      }
      return ary;
    },

    getFirstItem: function (ary) {
      for (const i in ary) {
        const obj = ary[i];
        return obj;
      }
      return null;
    },

    cleanObjectNulls: function (obj) {
      for (const i in obj) {
        if (obj[i] === null) {
          obj[i] = '';
        }
        if (typeof obj[i] === 'undefined') {
          obj[i] = '';
        }
      }
      return obj;
    },

    findObjectWithKey: function (ary, key, match) {
      for (const i in ary) {
        const obj = ary[i];

        if (parseInt(obj[key]) === parseInt(match) || obj[key] === match) {
          return obj;
        }
      }
      return null;
    },

    // sort based on key
    sortObjectsByKey: function (objs, keyString, mode) {
      objs.sort(function (a, b) {
        let textA = Utils().getDescendantProp(a, keyString);
        let textB = Utils().getDescendantProp(b, keyString);

        if (!textA || typeof textA === 'undefined') textA = '';
        if (!textB || typeof textB === 'undefined') textB = '';

        let result = 0;
        if (mode === 'alpha') {
          textA = textA.toUpperCase();
          textB = textB.toUpperCase();

          result = textA < textB ? -1 : textA > textB ? 1 : 0;
        } else if (mode === 'numeric') {
          if (textA === '') textA = 0;
          if (textB === '') textB = 0;
          textA = parseInt(textA);
          textB = parseInt(textB);

          result = textA - textB;
        } else if (mode === 'numeric-desc') {
          if (textA === '') textA = 0;
          if (textB === '') textB = 0;
          textA = parseInt(textA);
          textB = parseInt(textB);

          result = textB - textA;
        } else if (mode === 'date') {
          result = new Date(textA) - new Date(textB);
        }

        return result;
      });
      return objs;
    },

    getDescendantProp: function (obj, desc) {
      const arr = desc.split('.');
      while (arr.length && (obj = obj[arr.shift()]));
      return obj;
    },

    PMT: function (monthlyRate, monthlyPayments, presentValue, residualValue, advancedPayments) {
      const t1 = 1 + monthlyRate;
      const t2 = Math.pow(t1, monthlyPayments);
      const t3 = Math.pow(t1, monthlyPayments - advancedPayments);
      return (presentValue - residualValue / t2) / ((1 - 1 / t3) / monthlyRate + advancedPayments);
    },

    monthlyIncrease: function (amount, interest_rate) {
      let monthly_increase = Math.pow(1 + interest_rate / 100, 1 / 12) - 1;
      monthly_increase = monthly_increase * amount;
      return Math.round(monthly_increase * 100) / 100;
    },

    download_table_as_csv: function (table_id, separator = ',') {
      // Select rows from table_id
      const rows = document.querySelectorAll('table#' + table_id + ' tr');
      // Construct csv
      const csv = [];
      for (const element of rows) {
        const row = [],
          cols = element.querySelectorAll('td, th');
        for (const elem of cols) {
          // Clean innertext to remove multiple spaces and jumpline (break csv)
          let data = (elem.innerText ?? elem.textContent).replace(/(\r\n|\n|\r)/gm, '').replace(/(\s\s)/gm, ' ');
          // Escape double-quote with double-double-quote (see https://stackoverflow.com/questions/17808511/properly-escape-a-double-quote-in-csv)
          data = data.replace(/"/g, '""');
          // Push escaped string
          row.push('"' + data + '"');
        }
        csv.push(row.join(separator));
      }
      const csv_string = csv.join('\n');
      // Download it
      const filename = 'export_' + table_id + '_' + new Date().toLocaleDateString() + '.csv';
      Utils().triggerDownload('text/csv', csv_string, filename);
    },

    triggerDownload: function (contentType, str, fileName) {
      const link = document.createElement('a');
      link.style.display = 'none';
      link.setAttribute('target', '_blank');
      link.setAttribute('href', 'data:' + contentType + ';charset=utf-8,' + encodeURIComponent(str));
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },

    enableEditDateFields: function () {
      // get all date input fields
      let dateInputs = document.querySelectorAll('[type="date"]');
      dateInputs.forEach((el) => {
        // register double click event to change date input to text input and select the value
        el.addEventListener('dblclick', () => {
          el.type = 'text';

          // After changing input type with JS .select() wont work as usual
          // Needs timeout fn() to make it work
          setTimeout(() => {
            el.select();
          });
        });

        // register the focusout event to reset the input back to a date input field
        el.addEventListener('focusout', () => {
          el.type = 'date';
        });
      });
    },

    exportCsv: function () {
      const utils = Utils();
      utils.download_table_as_csv('result_table');
    },
  };

  return utils;
}
