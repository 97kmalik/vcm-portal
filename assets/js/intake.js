// Client intake: adapts its questions to the visitor, then opens an email with the answers
(function () {
  var form = document.getElementById('intake');
  var f = form.elements;
  var kinds = {
    investor: { need: 'I am', options: ['A new investor', 'A current VCM investor', 'A family office', 'An institution or fund', 'An international investor'], amount: 'Amount to invest', place: 'Preferred markets' },
    capital: { need: 'I am looking for', options: ['Debt', 'Equity', 'Debt and equity', 'Refinancing or recapitalization'], amount: 'Amount to raise', place: 'Project location' },
    advisory: { need: 'I need help with', options: ['Feasibility or strategy', 'Zoning and approvals', 'Permits and expediting', 'Ground-up development', 'Opportunity Zones', 'A public private partnership'], amount: 'Project budget', place: 'Project location' },
    property: { need: 'I want to', options: ['Buy property', 'Sell property', 'Lease space', 'Lease out my property'], amount: 'Price or budget', place: 'Property location' }
  };
  function text(id, value) { document.getElementById(id).textContent = value; }
  function adapt() {
    var k = kinds[f.type.value];
    text('need-label', k.need);
    text('amount-label', k.amount);
    text('place-label', k.place);
    f.need.textContent = '';
    k.options.forEach(function (o) { f.need.add(new Option(o)); });
  }
  var asked = new URLSearchParams(window.location.search).get('type');
  if (Object.prototype.hasOwnProperty.call(kinds, asked)) f.type.value = asked;
  Array.prototype.forEach.call(f.type, function (r) { r.addEventListener('change', adapt); });
  adapt();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var k = kinds[f.type.value];
    var title = form.querySelector('input[name="type"]:checked').parentNode.querySelector('strong').textContent;
    var name = f.first_name.value.trim() + ' ' + f.last_name.value.trim();
    var rows = [['Request', title], ['Name', name], ['Email', f.email.value], ['Phone', f.phone.value], ['Company', f.organization.value],
      ['Country', f.country.value], [k.need, f.need.value], [k.amount, f.amount.value], [k.place, f.location.value], ['Timing', f.timing.value], ['Notes', f.message.value]];
    var body = rows.filter(function (r) { return r[1].trim(); }).map(function (r) { return r[0] + ': ' + r[1].trim(); }).join('\r\n');
    window.location.href = 'mailto:info@vitalcm.com?subject=' + encodeURIComponent('Client intake: ' + title + ', ' + name) + '&body=' + encodeURIComponent(body);
    text('intake-status', 'Your email app should now be open. Press send there to finish. If nothing opened, write to info@vitalcm.com.');
  });
})();
