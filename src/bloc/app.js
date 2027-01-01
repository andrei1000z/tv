// „Bloc cu bloc”. Aceeași adresă pe toate ecranele: cu cod în link ești jucător, fără cod un ecran mare devine televizor.
import { startTv } from "./tv.js";
import { startPhone } from "./phone.js";

const ua = navigator.userAgent, code = (location.hash.match(/^#(\d{4})$/) || [])[1] || "";
const isTv = /smart-?tv|tizen|web0s|webos|netcast|bravia|hbbtv|vidaa|viera|crkey|googletv|android tv|\bAFT[A-Z]|roku/i.test(ua) && !/mobile safari/i.test(ua);
const small = Math.min(screen.width, screen.height) < 600 && "ontouchstart" in window || innerWidth < 760;
if (!code && (isTv || !small)) startTv(isTv); else startPhone(code, () => startTv(false));
