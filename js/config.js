/* config.js — NỘI DUNG: mật mã, chữ, ảnh, video, nhạc. Sửa thoải mái. */
const CONFIG = {
  passcode: "2412",
  hint: "Gợi ý: Đêm Giáng sinh (2412)",
  lockTitle: "Món quà dành cho em",
  lockPhoto: "img/1797411806528_144016948418706214_8675412535780153532_47daae314288885210b5016167627a4d.jpg",
  letterTitle: "Merry Christmas 🎄",
  letterParagraphs: [
    "Ngoài kia gió đông đã khẽ về, ánh đèn Giáng sinh cũng bắt đầu thắp sáng khắp phố phường. Anh gửi em bức thư nhỏ này cùng thật nhiều hơi ấm giữa mùa đông se lạnh.",
    "Chúc em có một mùa Giáng sinh thật bình an, vui vẻ, luôn giữ được nụ cười rạng rỡ trên môi và có những khoảnh khắc thật trọn vẹn, hạnh phúc bên gia đình và bên anhhh. ❤️",
    "Mong rằng dưới ánh sao đêm Noel, mọi điều dịu dàng nhất và những ước mơ của em sẽ nhẹ nhàng trở thành hiện thực.",
    "Chúc em Giáng sinh vui vẻ nhé! Anh yêu emmm! ❤️❄️"
  ],
  letterSign: "With love, ♡",
  openGiftLabel: "Mở quà 🎁",
  // ảnh trên quả cầu (đặt trong thư mục img/)
  photos: [
    "img/1797411781754_144016948418706214_8675412535780153532_4d3709d5abbb2da545d29567b338a678.jpg",
    "img/1797411781774_144016948418706214_8675412535780153532_4798780e3fc552cb37ce58686a2ea3af.jpg",
    "img/1797411806528_144016948418706214_8675412535780153532_47daae314288885210b5016167627a4d.jpg",
    "img/1797411838666_144016948418706214_8675412535780153532_782d14f234943704b739c2bdc89d63d3.jpg",
    "img/1797411838674_144016948418706214_8675412535780153532_135c7369839f37fca57801fa709ab1b7.jpg",
    "img/1797411838681_144016948418706214_8675412535780153532_bf05cb9291b8580791aa72e95a0b25c5.jpg",
    "img/1797411838687_144016948418706214_8675412535780153532_fa61409284c12d5c4eef8088e9d1c739.jpg",
    "img/1797411838692_144016948418706214_8675412535780153532_d767e88c2b64249970bc0f1140a2b018.jpg",
    "img/1797411838697_144016948418706214_8675412535780153532_43279870ff70f1ed29154f629a478581.jpg",
    "img/1797411838701_144016948418706214_8675412535780153532_e3582810df3afe55f9f2926ee13ada53.jpg",
    "img/1797411838704_144016948418706214_8675412535780153532_718f303098313ddc955ae1a9909b70af.jpg",
    "img/1797411838707_144016948418706214_8675412535780153532_5bb429c95630464e33d93f7ec443c659.jpg"
  ],
  // video trên quả cầu: chạy không tiếng; bấm vào để phóng to + nghe tiếng, bấm lần nữa để thu về
  videos: [
    "img/1797411777363_144016948418706214_8675412535780153532.mp4"
  ],
  music: "assets/music.mp3",
  showMusicButton: false,     // video gốc không có nút nhạc; bật true nếu muốn nút nhỏ góc trên phải
  autoHighlightEvery: 0,      // 0 = chỉ highlight khi bấm ảnh (như video); >0 = tự highlight mỗi N giây
};
