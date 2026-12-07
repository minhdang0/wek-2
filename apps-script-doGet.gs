/**
 * DÁN HÀM NÀY VÀO GOOGLE APPS SCRIPT (cùng project đang nhận RSVP — có sẵn hàm doPost)
 * rồi Deploy lại: Deploy → Manage deployments → Edit → Version: New version → Deploy.
 *
 * Thiệp gọi:  GET <rsvp.endpoint>?action=wishes
 * Hàm trả về danh sách các dòng trong sheet đầu tiên dưới dạng JSON,
 * mỗi dòng là 1 object với khoá = tên cột ở dòng tiêu đề (vd: Thời gian, Tên, Tham dự, Khách của, Số người, Lời chúc).
 * Thiệp tự nhận ra cột tên / lời chúc / thời gian dù đặt tên tiếng Việt hay tiếng Anh.
 * Chỉ dòng có lời chúc mới được hiện.
 */
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || "";
  if (action !== "wishes") {
    return ContentService.createTextOutput("ok");
  }
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  var rows = sheet.getDataRange().getValues();
  var head = rows.shift() || [];
  var data = rows
    .map(function (r) {
      var o = {};
      head.forEach(function (h, i) {
        var v = r[i];
        o[String(h || "col" + i)] = v instanceof Date ? v.toISOString() : v;
      });
      return o;
    })
    .filter(function (o) {
      return Object.keys(o).some(function (k) {
        return /chúc|chuc|message|wish/i.test(k) && String(o[k]).trim();
      });
    });
  return ContentService.createTextOutput(JSON.stringify({ data: data })).setMimeType(ContentService.MimeType.JSON);
}
