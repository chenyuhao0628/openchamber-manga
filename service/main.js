import { createRequire as __ocCreateRequire } from 'node:module'; import { fileURLToPath as __ocFileURLToPath } from 'node:url'; import { dirname as __ocDirname } from 'node:path'; const require = __ocCreateRequire(import.meta.url); const __filename = __ocFileURLToPath(import.meta.url); const __dirname = __ocDirname(__filename);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/node-unrar-js/dist/js/Extractor.js
var require_Extractor = __commonJS({
  "node_modules/node-unrar-js/dist/js/Extractor.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.Extractor = exports.UnrarError = void 0;
    var ERROR_CODE = {
      0: "ERAR_SUCCESS",
      10: "ERAR_END_ARCHIVE",
      11: "ERAR_NO_MEMORY",
      12: "ERAR_BAD_DATA",
      13: "ERAR_BAD_ARCHIVE",
      14: "ERAR_UNKNOWN_FORMAT",
      15: "ERAR_EOPEN",
      16: "ERAR_ECREATE",
      17: "ERAR_ECLOSE",
      18: "ERAR_EREAD",
      19: "ERAR_EWRITE",
      20: "ERAR_SMALL_BUF",
      21: "ERAR_UNKNOWN",
      22: "ERAR_MISSING_PASSWORD",
      23: "ERAR_EREFERENCE",
      24: "ERAR_BAD_PASSWORD"
    };
    var ERROR_MSG = {
      ERAR_NO_MEMORY: "Not enough memory",
      ERAR_BAD_DATA: "Archive header or data are damaged",
      ERAR_BAD_ARCHIVE: "File is not RAR archive",
      ERAR_UNKNOWN_FORMAT: "Unknown archive format",
      ERAR_EOPEN: "File open error",
      ERAR_ECREATE: "File create error",
      ERAR_ECLOSE: "File close error",
      ERAR_EREAD: "File read error",
      ERAR_EWRITE: "File write error",
      ERAR_SMALL_BUF: "Buffer for archive comment is too small, comment truncated",
      ERAR_UNKNOWN: "Unknown error",
      ERAR_MISSING_PASSWORD: "Password for encrypted file or header is not specified",
      ERAR_EREFERENCE: "Cannot open file source for reference record",
      ERAR_BAD_PASSWORD: "Wrong password is specified"
    };
    var UnrarError = class extends Error {
      constructor(reason, message, file) {
        super(message);
        this.reason = reason;
        this.file = file;
      }
    };
    exports.UnrarError = UnrarError;
    var Extractor = class {
      // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
      constructor(unrar, password = "") {
        this.unrar = unrar;
        this._password = password;
        this._archive = null;
      }
      getFileList() {
        const arcHeader = this.openArc(true);
        function* getFileHeaders() {
          while (true) {
            const arcFile = this.processNextFile(() => true);
            if (arcFile === "ERAR_END_ARCHIVE") {
              break;
            }
            yield arcFile.fileHeader;
          }
          this.closeArc();
        }
        return { arcHeader, fileHeaders: getFileHeaders.call(this) };
      }
      extract({ files, password } = {}) {
        const arcHeader = this.openArc(false, password);
        function* getFiles() {
          let count = 0;
          while (true) {
            let shouldSkip = () => false;
            if (Array.isArray(files)) {
              if (count === files.length) {
                break;
              }
              shouldSkip = ({ name }) => !files.includes(name);
            } else if (files) {
              shouldSkip = (fileHeader) => !files(fileHeader);
            }
            const arcFile = this.processNextFile(shouldSkip);
            if (arcFile === "ERAR_END_ARCHIVE") {
              break;
            }
            if (arcFile.extraction === "skipped") {
              continue;
            }
            count++;
            yield {
              fileHeader: arcFile.fileHeader
            };
          }
          this.closeArc();
        }
        return { arcHeader, files: getFiles.call(this) };
      }
      fileCreated(filename) {
        return;
      }
      close(fd) {
        this.closeFile(fd);
      }
      openArc(listOnly, password) {
        this._archive = new this.unrar.RarArchive();
        const header = this._archive.open(this._filePath, password ? password : this._password, listOnly);
        if (header.state.errCode !== 0) {
          throw this.getFailException(header.state.errCode, header.state.errType);
        }
        return {
          comment: header.comment,
          flags: {
            volume: (header.flags & 1) !== 0,
            lock: (header.flags & 4) !== 0,
            solid: (header.flags & 8) !== 0,
            authInfo: (header.flags & 32) !== 0,
            recoveryRecord: (header.flags & 64) !== 0,
            headerEncrypted: (header.flags & 128) !== 0
          }
        };
      }
      processNextFile(shouldSkip) {
        function getDateString(dosTime) {
          const bitLen = [5, 6, 5, 5, 4, 7];
          let parts = [];
          for (const len of bitLen) {
            parts.push(dosTime & (1 << len) - 1);
            dosTime >>= len;
          }
          parts = parts.reverse();
          const pad = (num) => num < 10 ? "0" + num : "" + num;
          return `${1980 + parts[0]}-${pad(parts[1])}-${pad(parts[2])}T${pad(parts[3])}:${pad(parts[4])}:${pad(parts[5] * 2)}.000`;
        }
        function getMethod(method) {
          const methodMap = {
            48: "Storing",
            49: "Fastest",
            50: "Fast",
            51: "Normal",
            52: "Good",
            53: "Best"
          };
          return methodMap[method] || "Unknown";
        }
        const arcFileHeader = this._archive.getFileHeader();
        if (arcFileHeader.state.errCode === 10) {
          return "ERAR_END_ARCHIVE";
        }
        if (arcFileHeader.state.errCode !== 0) {
          throw this.getFailException(arcFileHeader.state.errCode, arcFileHeader.state.errType);
        }
        const fileHeader = {
          name: arcFileHeader.name,
          flags: {
            encrypted: (arcFileHeader.flags & 4) !== 0,
            solid: (arcFileHeader.flags & 16) !== 0,
            directory: (arcFileHeader.flags & 32) !== 0
          },
          packSize: arcFileHeader.packSize,
          unpSize: arcFileHeader.unpSize,
          // hostOS: arcFileHeader.hostOS
          crc: arcFileHeader.crc,
          time: getDateString(arcFileHeader.time),
          unpVer: `${Math.floor(arcFileHeader.unpVer / 10)}.${arcFileHeader.unpVer % 10}`,
          method: getMethod(arcFileHeader.method),
          comment: arcFileHeader.comment
          // // fileAttr: arcFileHeader.fileAttr,
        };
        const skip = shouldSkip(fileHeader);
        const fileState = this._archive.readFile(skip);
        if (fileState.errCode !== 0) {
          throw this.getFailException(fileState.errCode, fileState.errType, fileHeader.name);
        }
        return {
          fileHeader,
          extraction: skip ? "skipped" : "extracted"
        };
      }
      closeArc() {
        this._archive.delete();
        this._archive = null;
      }
      getFailException(errCode, _errType, file) {
        const reason = ERROR_CODE[errCode];
        this.closeArc();
        return new UnrarError(reason, ERROR_MSG[reason], file);
      }
    };
    exports.Extractor = Extractor;
  }
});

// node_modules/node-unrar-js/dist/js/ExtractorFile.js
var require_ExtractorFile = __commonJS({
  "node_modules/node-unrar-js/dist/js/ExtractorFile.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __setModuleDefault = exports && exports.__setModuleDefault || (Object.create ? (function(o, v) {
      Object.defineProperty(o, "default", { enumerable: true, value: v });
    }) : function(o, v) {
      o["default"] = v;
    });
    var __importStar = exports && exports.__importStar || function(mod) {
      if (mod && mod.__esModule) return mod;
      var result = {};
      if (mod != null) {
        for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
      }
      __setModuleDefault(result, mod);
      return result;
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ExtractorFile = void 0;
    var fs = __importStar(__require("fs"));
    var path11 = __importStar(__require("path"));
    var Extractor_1 = require_Extractor();
    var ExtractorFile = class extends Extractor_1.Extractor {
      constructor(unrar, filepath, targetPath, password, filenameTransform) {
        super(unrar, password);
        this.filenameTransform = filenameTransform;
        this._filePath = filepath;
        this.fileMap = {};
        this._target = targetPath;
      }
      open(filename) {
        const fd = fs.openSync(filename, "r");
        this.fileMap[fd] = {
          size: fs.fstatSync(fd).size,
          pos: 0,
          name: filename
        };
        return fd;
      }
      create(filename) {
        const fullpath = path11.join(this._target, this.filenameTransform(filename));
        const dir = path11.parse(fullpath).dir;
        if (dir !== "") {
          fs.mkdirSync(dir, { recursive: true });
        }
        const fd = fs.openSync(fullpath, "w");
        this.fileMap[fd] = {
          size: 0,
          pos: 0,
          name: filename
        };
        return fd;
      }
      closeFile(fd) {
        delete this.fileMap[fd];
        fs.closeSync(fd);
      }
      read(fd, buf, size) {
        const file = this.fileMap[fd];
        const buffer = Buffer.allocUnsafe(size);
        const readed = fs.readSync(fd, buffer, 0, size, file.pos);
        this.unrar.HEAPU8.set(buffer, buf);
        file.pos += readed;
        return readed;
      }
      write(fd, buf, size) {
        const file = this.fileMap[fd];
        const writeNum = fs.writeSync(fd, Buffer.from(this.unrar.HEAPU8.subarray(buf, buf + size)), 0, size);
        file.pos += writeNum;
        file.size += writeNum;
        return writeNum === size;
      }
      tell(fd) {
        return this.fileMap[fd].pos;
      }
      seek(fd, pos, method) {
        const file = this.fileMap[fd];
        let newPos = file.pos;
        if (method === "SET") {
          newPos = 0;
        } else if (method === "END") {
          newPos = file.size;
        }
        newPos += pos;
        if (newPos < 0 || newPos > file.size) {
          return false;
        }
        file.pos = newPos;
        return true;
      }
    };
    exports.ExtractorFile = ExtractorFile;
  }
});

// node_modules/node-unrar-js/dist/js/unrar.js
var require_unrar = __commonJS({
  "node_modules/node-unrar-js/dist/js/unrar.js"(exports, module) {
    var Module = (() => {
      var _scriptDir = typeof document !== "undefined" && document.currentScript ? document.currentScript.src : void 0;
      if (typeof __filename !== "undefined") _scriptDir = _scriptDir || __filename;
      return (function(Module2) {
        Module2 = Module2 || {};
        var Module2 = typeof Module2 != "undefined" ? Module2 : {};
        var readyPromiseResolve, readyPromiseReject;
        Module2["ready"] = new Promise(function(resolve, reject) {
          readyPromiseResolve = resolve;
          readyPromiseReject = reject;
        });
        var moduleOverrides = Object.assign({}, Module2);
        var arguments_ = [];
        var thisProgram = "./this.program";
        var quit_ = (status, toThrow) => {
          throw toThrow;
        };
        var ENVIRONMENT_IS_WEB = false;
        var ENVIRONMENT_IS_WORKER = false;
        var ENVIRONMENT_IS_NODE = true;
        var scriptDirectory = "";
        function locateFile(path11) {
          if (Module2["locateFile"]) {
            return Module2["locateFile"](path11, scriptDirectory);
          }
          return scriptDirectory + path11;
        }
        var read_, readAsync, readBinary;
        function logExceptionOnExit(e) {
          if (e instanceof ExitStatus) return;
          let toLog = e;
          err("exiting due to exception: " + toLog);
        }
        var fs;
        var nodePath;
        var requireNodeFS;
        if (ENVIRONMENT_IS_NODE) {
          if (ENVIRONMENT_IS_WORKER) {
            scriptDirectory = __require("path").dirname(scriptDirectory) + "/";
          } else {
            scriptDirectory = __dirname + "/";
          }
          requireNodeFS = () => {
            if (!nodePath) {
              fs = __require("fs");
              nodePath = __require("path");
            }
          };
          read_ = function shell_read(filename, binary) {
            requireNodeFS();
            filename = nodePath["normalize"](filename);
            return fs.readFileSync(filename, binary ? void 0 : "utf8");
          };
          readBinary = (filename) => {
            var ret = read_(filename, true);
            if (!ret.buffer) {
              ret = new Uint8Array(ret);
            }
            return ret;
          };
          readAsync = (filename, onload, onerror) => {
            requireNodeFS();
            filename = nodePath["normalize"](filename);
            fs.readFile(filename, function(err2, data) {
              if (err2) onerror(err2);
              else onload(data.buffer);
            });
          };
          if (process["argv"].length > 1) {
            thisProgram = process["argv"][1].replace(/\\/g, "/");
          }
          arguments_ = process["argv"].slice(2);
          process["on"]("uncaughtException", function(ex) {
            if (!(ex instanceof ExitStatus)) {
              throw ex;
            }
          });
          process["on"]("unhandledRejection", function(reason) {
            throw reason;
          });
          quit_ = (status, toThrow) => {
            if (keepRuntimeAlive()) {
              process["exitCode"] = status;
              throw toThrow;
            }
            logExceptionOnExit(toThrow);
            process["exit"](status);
          };
          Module2["inspect"] = function() {
            return "[Emscripten Module object]";
          };
        } else {
        }
        var out = Module2["print"] || console.log.bind(console);
        var err = Module2["printErr"] || console.warn.bind(console);
        Object.assign(Module2, moduleOverrides);
        moduleOverrides = null;
        if (Module2["arguments"]) arguments_ = Module2["arguments"];
        if (Module2["thisProgram"]) thisProgram = Module2["thisProgram"];
        if (Module2["quit"]) quit_ = Module2["quit"];
        var tempRet0 = 0;
        var setTempRet0 = (value) => {
          tempRet0 = value;
        };
        var getTempRet0 = () => tempRet0;
        var wasmBinary;
        if (Module2["wasmBinary"]) wasmBinary = Module2["wasmBinary"];
        var noExitRuntime = Module2["noExitRuntime"] || true;
        if (typeof WebAssembly != "object") {
          abort("no native wasm support detected");
        }
        var wasmMemory;
        var ABORT = false;
        var EXITSTATUS;
        function assert(condition, text) {
          if (!condition) {
            abort(text);
          }
        }
        var UTF8Decoder = typeof TextDecoder != "undefined" ? new TextDecoder("utf8") : void 0;
        function UTF8ArrayToString(heapOrArray, idx, maxBytesToRead) {
          var endIdx = idx + maxBytesToRead;
          var endPtr = idx;
          while (heapOrArray[endPtr] && !(endPtr >= endIdx)) ++endPtr;
          if (endPtr - idx > 16 && heapOrArray.buffer && UTF8Decoder) {
            return UTF8Decoder.decode(heapOrArray.subarray(idx, endPtr));
          } else {
            var str = "";
            while (idx < endPtr) {
              var u0 = heapOrArray[idx++];
              if (!(u0 & 128)) {
                str += String.fromCharCode(u0);
                continue;
              }
              var u1 = heapOrArray[idx++] & 63;
              if ((u0 & 224) == 192) {
                str += String.fromCharCode((u0 & 31) << 6 | u1);
                continue;
              }
              var u2 = heapOrArray[idx++] & 63;
              if ((u0 & 240) == 224) {
                u0 = (u0 & 15) << 12 | u1 << 6 | u2;
              } else {
                u0 = (u0 & 7) << 18 | u1 << 12 | u2 << 6 | heapOrArray[idx++] & 63;
              }
              if (u0 < 65536) {
                str += String.fromCharCode(u0);
              } else {
                var ch = u0 - 65536;
                str += String.fromCharCode(55296 | ch >> 10, 56320 | ch & 1023);
              }
            }
          }
          return str;
        }
        function UTF8ToString(ptr, maxBytesToRead) {
          return ptr ? UTF8ArrayToString(HEAPU8, ptr, maxBytesToRead) : "";
        }
        function stringToUTF8Array(str, heap, outIdx, maxBytesToWrite) {
          if (!(maxBytesToWrite > 0)) return 0;
          var startIdx = outIdx;
          var endIdx = outIdx + maxBytesToWrite - 1;
          for (var i = 0; i < str.length; ++i) {
            var u = str.charCodeAt(i);
            if (u >= 55296 && u <= 57343) {
              var u1 = str.charCodeAt(++i);
              u = 65536 + ((u & 1023) << 10) | u1 & 1023;
            }
            if (u <= 127) {
              if (outIdx >= endIdx) break;
              heap[outIdx++] = u;
            } else if (u <= 2047) {
              if (outIdx + 1 >= endIdx) break;
              heap[outIdx++] = 192 | u >> 6;
              heap[outIdx++] = 128 | u & 63;
            } else if (u <= 65535) {
              if (outIdx + 2 >= endIdx) break;
              heap[outIdx++] = 224 | u >> 12;
              heap[outIdx++] = 128 | u >> 6 & 63;
              heap[outIdx++] = 128 | u & 63;
            } else {
              if (outIdx + 3 >= endIdx) break;
              heap[outIdx++] = 240 | u >> 18;
              heap[outIdx++] = 128 | u >> 12 & 63;
              heap[outIdx++] = 128 | u >> 6 & 63;
              heap[outIdx++] = 128 | u & 63;
            }
          }
          heap[outIdx] = 0;
          return outIdx - startIdx;
        }
        function stringToUTF8(str, outPtr, maxBytesToWrite) {
          return stringToUTF8Array(str, HEAPU8, outPtr, maxBytesToWrite);
        }
        function lengthBytesUTF8(str) {
          var len = 0;
          for (var i = 0; i < str.length; ++i) {
            var u = str.charCodeAt(i);
            if (u >= 55296 && u <= 57343) u = 65536 + ((u & 1023) << 10) | str.charCodeAt(++i) & 1023;
            if (u <= 127) ++len;
            else if (u <= 2047) len += 2;
            else if (u <= 65535) len += 3;
            else len += 4;
          }
          return len;
        }
        var UTF16Decoder = typeof TextDecoder != "undefined" ? new TextDecoder("utf-16le") : void 0;
        function UTF16ToString(ptr, maxBytesToRead) {
          var endPtr = ptr;
          var idx = endPtr >> 1;
          var maxIdx = idx + maxBytesToRead / 2;
          while (!(idx >= maxIdx) && HEAPU16[idx]) ++idx;
          endPtr = idx << 1;
          if (endPtr - ptr > 32 && UTF16Decoder) {
            return UTF16Decoder.decode(HEAPU8.subarray(ptr, endPtr));
          } else {
            var str = "";
            for (var i = 0; !(i >= maxBytesToRead / 2); ++i) {
              var codeUnit = HEAP16[ptr + i * 2 >> 1];
              if (codeUnit == 0) break;
              str += String.fromCharCode(codeUnit);
            }
            return str;
          }
        }
        function stringToUTF16(str, outPtr, maxBytesToWrite) {
          if (maxBytesToWrite === void 0) {
            maxBytesToWrite = 2147483647;
          }
          if (maxBytesToWrite < 2) return 0;
          maxBytesToWrite -= 2;
          var startPtr = outPtr;
          var numCharsToWrite = maxBytesToWrite < str.length * 2 ? maxBytesToWrite / 2 : str.length;
          for (var i = 0; i < numCharsToWrite; ++i) {
            var codeUnit = str.charCodeAt(i);
            HEAP16[outPtr >> 1] = codeUnit;
            outPtr += 2;
          }
          HEAP16[outPtr >> 1] = 0;
          return outPtr - startPtr;
        }
        function lengthBytesUTF16(str) {
          return str.length * 2;
        }
        function UTF32ToString(ptr, maxBytesToRead) {
          var i = 0;
          var str = "";
          while (!(i >= maxBytesToRead / 4)) {
            var utf32 = HEAP32[ptr + i * 4 >> 2];
            if (utf32 == 0) break;
            ++i;
            if (utf32 >= 65536) {
              var ch = utf32 - 65536;
              str += String.fromCharCode(55296 | ch >> 10, 56320 | ch & 1023);
            } else {
              str += String.fromCharCode(utf32);
            }
          }
          return str;
        }
        function stringToUTF32(str, outPtr, maxBytesToWrite) {
          if (maxBytesToWrite === void 0) {
            maxBytesToWrite = 2147483647;
          }
          if (maxBytesToWrite < 4) return 0;
          var startPtr = outPtr;
          var endPtr = startPtr + maxBytesToWrite - 4;
          for (var i = 0; i < str.length; ++i) {
            var codeUnit = str.charCodeAt(i);
            if (codeUnit >= 55296 && codeUnit <= 57343) {
              var trailSurrogate = str.charCodeAt(++i);
              codeUnit = 65536 + ((codeUnit & 1023) << 10) | trailSurrogate & 1023;
            }
            HEAP32[outPtr >> 2] = codeUnit;
            outPtr += 4;
            if (outPtr + 4 > endPtr) break;
          }
          HEAP32[outPtr >> 2] = 0;
          return outPtr - startPtr;
        }
        function lengthBytesUTF32(str) {
          var len = 0;
          for (var i = 0; i < str.length; ++i) {
            var codeUnit = str.charCodeAt(i);
            if (codeUnit >= 55296 && codeUnit <= 57343) ++i;
            len += 4;
          }
          return len;
        }
        function allocateUTF8(str) {
          var size = lengthBytesUTF8(str) + 1;
          var ret = _malloc(size);
          if (ret) stringToUTF8Array(str, HEAP8, ret, size);
          return ret;
        }
        function writeAsciiToMemory(str, buffer2, dontAddNull) {
          for (var i = 0; i < str.length; ++i) {
            HEAP8[buffer2++ >> 0] = str.charCodeAt(i);
          }
          if (!dontAddNull) HEAP8[buffer2 >> 0] = 0;
        }
        var buffer, HEAP8, HEAPU8, HEAP16, HEAPU16, HEAP32, HEAPU32, HEAPF32, HEAPF64;
        function updateGlobalBufferAndViews(buf) {
          buffer = buf;
          Module2["HEAP8"] = HEAP8 = new Int8Array(buf);
          Module2["HEAP16"] = HEAP16 = new Int16Array(buf);
          Module2["HEAP32"] = HEAP32 = new Int32Array(buf);
          Module2["HEAPU8"] = HEAPU8 = new Uint8Array(buf);
          Module2["HEAPU16"] = HEAPU16 = new Uint16Array(buf);
          Module2["HEAPU32"] = HEAPU32 = new Uint32Array(buf);
          Module2["HEAPF32"] = HEAPF32 = new Float32Array(buf);
          Module2["HEAPF64"] = HEAPF64 = new Float64Array(buf);
        }
        var INITIAL_MEMORY = Module2["INITIAL_MEMORY"] || 16777216;
        var wasmTable;
        var __ATPRERUN__ = [];
        var __ATINIT__ = [];
        var __ATPOSTRUN__ = [];
        var runtimeInitialized = false;
        function keepRuntimeAlive() {
          return noExitRuntime;
        }
        function preRun() {
          if (Module2["preRun"]) {
            if (typeof Module2["preRun"] == "function") Module2["preRun"] = [Module2["preRun"]];
            while (Module2["preRun"].length) {
              addOnPreRun(Module2["preRun"].shift());
            }
          }
          callRuntimeCallbacks(__ATPRERUN__);
        }
        function initRuntime() {
          runtimeInitialized = true;
          callRuntimeCallbacks(__ATINIT__);
        }
        function postRun() {
          if (Module2["postRun"]) {
            if (typeof Module2["postRun"] == "function") Module2["postRun"] = [Module2["postRun"]];
            while (Module2["postRun"].length) {
              addOnPostRun(Module2["postRun"].shift());
            }
          }
          callRuntimeCallbacks(__ATPOSTRUN__);
        }
        function addOnPreRun(cb) {
          __ATPRERUN__.unshift(cb);
        }
        function addOnInit(cb) {
          __ATINIT__.unshift(cb);
        }
        function addOnPostRun(cb) {
          __ATPOSTRUN__.unshift(cb);
        }
        var runDependencies = 0;
        var runDependencyWatcher = null;
        var dependenciesFulfilled = null;
        function addRunDependency(id) {
          runDependencies++;
          if (Module2["monitorRunDependencies"]) {
            Module2["monitorRunDependencies"](runDependencies);
          }
        }
        function removeRunDependency(id) {
          runDependencies--;
          if (Module2["monitorRunDependencies"]) {
            Module2["monitorRunDependencies"](runDependencies);
          }
          if (runDependencies == 0) {
            if (runDependencyWatcher !== null) {
              clearInterval(runDependencyWatcher);
              runDependencyWatcher = null;
            }
            if (dependenciesFulfilled) {
              var callback = dependenciesFulfilled;
              dependenciesFulfilled = null;
              callback();
            }
          }
        }
        function abort(what) {
          {
            if (Module2["onAbort"]) {
              Module2["onAbort"](what);
            }
          }
          what = "Aborted(" + what + ")";
          err(what);
          ABORT = true;
          EXITSTATUS = 1;
          what += ". Build with -sASSERTIONS for more info.";
          var e = new WebAssembly.RuntimeError(what);
          readyPromiseReject(e);
          throw e;
        }
        var dataURIPrefix = "data:application/octet-stream;base64,";
        function isDataURI(filename) {
          return filename.startsWith(dataURIPrefix);
        }
        var wasmBinaryFile;
        wasmBinaryFile = "unrar.wasm";
        if (!isDataURI(wasmBinaryFile)) {
          wasmBinaryFile = locateFile(wasmBinaryFile);
        }
        function getBinary(file) {
          try {
            if (file == wasmBinaryFile && wasmBinary) {
              return new Uint8Array(wasmBinary);
            }
            if (readBinary) {
              return readBinary(file);
            } else {
              throw "both async and sync fetching of the wasm failed";
            }
          } catch (err2) {
            abort(err2);
          }
        }
        function getBinaryPromise() {
          if (!wasmBinary && (ENVIRONMENT_IS_WEB || ENVIRONMENT_IS_WORKER)) {
            if (typeof fetch == "function") {
              return fetch(wasmBinaryFile, { credentials: "same-origin" }).then(function(response) {
                if (!response["ok"]) {
                  throw "failed to load wasm binary file at '" + wasmBinaryFile + "'";
                }
                return response["arrayBuffer"]();
              }).catch(function() {
                return getBinary(wasmBinaryFile);
              });
            }
          }
          return Promise.resolve().then(function() {
            return getBinary(wasmBinaryFile);
          });
        }
        function createWasm() {
          var info = { "a": asmLibraryArg };
          function receiveInstance(instance, module2) {
            var exports3 = instance.exports;
            Module2["asm"] = exports3;
            wasmMemory = Module2["asm"]["ka"];
            updateGlobalBufferAndViews(wasmMemory.buffer);
            wasmTable = Module2["asm"]["oa"];
            addOnInit(Module2["asm"]["la"]);
            removeRunDependency("wasm-instantiate");
          }
          addRunDependency("wasm-instantiate");
          function receiveInstantiationResult(result) {
            receiveInstance(result["instance"]);
          }
          function instantiateArrayBuffer(receiver) {
            return getBinaryPromise().then(function(binary) {
              return WebAssembly.instantiate(binary, info);
            }).then(function(instance) {
              return instance;
            }).then(receiver, function(reason) {
              err("failed to asynchronously prepare wasm: " + reason);
              abort(reason);
            });
          }
          function instantiateAsync() {
            if (!wasmBinary && typeof WebAssembly.instantiateStreaming == "function" && !isDataURI(wasmBinaryFile) && !ENVIRONMENT_IS_NODE && typeof fetch == "function") {
              return fetch(wasmBinaryFile, { credentials: "same-origin" }).then(function(response) {
                var result = WebAssembly.instantiateStreaming(response, info);
                return result.then(receiveInstantiationResult, function(reason) {
                  err("wasm streaming compile failed: " + reason);
                  err("falling back to ArrayBuffer instantiation");
                  return instantiateArrayBuffer(receiveInstantiationResult);
                });
              });
            } else {
              return instantiateArrayBuffer(receiveInstantiationResult);
            }
          }
          if (Module2["instantiateWasm"]) {
            try {
              var exports2 = Module2["instantiateWasm"](info, receiveInstance);
              return exports2;
            } catch (e) {
              err("Module.instantiateWasm callback failed with error: " + e);
              return false;
            }
          }
          instantiateAsync().catch(readyPromiseReject);
          return {};
        }
        function callRuntimeCallbacks(callbacks) {
          while (callbacks.length > 0) {
            var callback = callbacks.shift();
            if (typeof callback == "function") {
              callback(Module2);
              continue;
            }
            var func = callback.func;
            if (typeof func == "number") {
              if (callback.arg === void 0) {
                getWasmTableEntry(func)();
              } else {
                getWasmTableEntry(func)(callback.arg);
              }
            } else {
              func(callback.arg === void 0 ? null : callback.arg);
            }
          }
        }
        var wasmTableMirror = [];
        function getWasmTableEntry(funcPtr) {
          var func = wasmTableMirror[funcPtr];
          if (!func) {
            if (funcPtr >= wasmTableMirror.length) wasmTableMirror.length = funcPtr + 1;
            wasmTableMirror[funcPtr] = func = wasmTable.get(funcPtr);
          }
          return func;
        }
        function ___cxa_allocate_exception(size) {
          return _malloc(size + 24) + 24;
        }
        var exceptionCaught = [];
        function exception_addRef(info) {
          info.add_ref();
        }
        var uncaughtExceptionCount = 0;
        function ___cxa_begin_catch(ptr) {
          var info = new ExceptionInfo(ptr);
          if (!info.get_caught()) {
            info.set_caught(true);
            uncaughtExceptionCount--;
          }
          info.set_rethrown(false);
          exceptionCaught.push(info);
          exception_addRef(info);
          return info.get_exception_ptr();
        }
        var exceptionLast = 0;
        function ExceptionInfo(excPtr) {
          this.excPtr = excPtr;
          this.ptr = excPtr - 24;
          this.set_type = function(type) {
            HEAPU32[this.ptr + 4 >> 2] = type;
          };
          this.get_type = function() {
            return HEAPU32[this.ptr + 4 >> 2];
          };
          this.set_destructor = function(destructor) {
            HEAPU32[this.ptr + 8 >> 2] = destructor;
          };
          this.get_destructor = function() {
            return HEAPU32[this.ptr + 8 >> 2];
          };
          this.set_refcount = function(refcount) {
            HEAP32[this.ptr >> 2] = refcount;
          };
          this.set_caught = function(caught) {
            caught = caught ? 1 : 0;
            HEAP8[this.ptr + 12 >> 0] = caught;
          };
          this.get_caught = function() {
            return HEAP8[this.ptr + 12 >> 0] != 0;
          };
          this.set_rethrown = function(rethrown) {
            rethrown = rethrown ? 1 : 0;
            HEAP8[this.ptr + 13 >> 0] = rethrown;
          };
          this.get_rethrown = function() {
            return HEAP8[this.ptr + 13 >> 0] != 0;
          };
          this.init = function(type, destructor) {
            this.set_adjusted_ptr(0);
            this.set_type(type);
            this.set_destructor(destructor);
            this.set_refcount(0);
            this.set_caught(false);
            this.set_rethrown(false);
          };
          this.add_ref = function() {
            var value = HEAP32[this.ptr >> 2];
            HEAP32[this.ptr >> 2] = value + 1;
          };
          this.release_ref = function() {
            var prev = HEAP32[this.ptr >> 2];
            HEAP32[this.ptr >> 2] = prev - 1;
            return prev === 1;
          };
          this.set_adjusted_ptr = function(adjustedPtr) {
            HEAPU32[this.ptr + 16 >> 2] = adjustedPtr;
          };
          this.get_adjusted_ptr = function() {
            return HEAPU32[this.ptr + 16 >> 2];
          };
          this.get_exception_ptr = function() {
            var isPointer = ___cxa_is_pointer_type(this.get_type());
            if (isPointer) {
              return HEAPU32[this.excPtr >> 2];
            }
            var adjusted = this.get_adjusted_ptr();
            if (adjusted !== 0) return adjusted;
            return this.excPtr;
          };
        }
        function ___cxa_free_exception(ptr) {
          return _free(new ExceptionInfo(ptr).ptr);
        }
        function exception_decRef(info) {
          if (info.release_ref() && !info.get_rethrown()) {
            var destructor = info.get_destructor();
            if (destructor) {
              getWasmTableEntry(destructor)(info.excPtr);
            }
            ___cxa_free_exception(info.excPtr);
          }
        }
        function ___cxa_end_catch() {
          _setThrew(0);
          var info = exceptionCaught.pop();
          exception_decRef(info);
          exceptionLast = 0;
        }
        function ___resumeException(ptr) {
          if (!exceptionLast) {
            exceptionLast = ptr;
          }
          throw ptr;
        }
        function ___cxa_find_matching_catch_2() {
          var thrown = exceptionLast;
          if (!thrown) {
            setTempRet0(0);
            return 0;
          }
          var info = new ExceptionInfo(thrown);
          info.set_adjusted_ptr(thrown);
          var thrownType = info.get_type();
          if (!thrownType) {
            setTempRet0(0);
            return thrown;
          }
          var typeArray = Array.prototype.slice.call(arguments);
          for (var i = 0; i < typeArray.length; i++) {
            var caughtType = typeArray[i];
            if (caughtType === 0 || caughtType === thrownType) {
              break;
            }
            var adjusted_ptr_addr = info.ptr + 16;
            if (___cxa_can_catch(caughtType, thrownType, adjusted_ptr_addr)) {
              setTempRet0(caughtType);
              return thrown;
            }
          }
          setTempRet0(thrownType);
          return thrown;
        }
        function ___cxa_find_matching_catch_3() {
          var thrown = exceptionLast;
          if (!thrown) {
            setTempRet0(0);
            return 0;
          }
          var info = new ExceptionInfo(thrown);
          info.set_adjusted_ptr(thrown);
          var thrownType = info.get_type();
          if (!thrownType) {
            setTempRet0(0);
            return thrown;
          }
          var typeArray = Array.prototype.slice.call(arguments);
          for (var i = 0; i < typeArray.length; i++) {
            var caughtType = typeArray[i];
            if (caughtType === 0 || caughtType === thrownType) {
              break;
            }
            var adjusted_ptr_addr = info.ptr + 16;
            if (___cxa_can_catch(caughtType, thrownType, adjusted_ptr_addr)) {
              setTempRet0(caughtType);
              return thrown;
            }
          }
          setTempRet0(thrownType);
          return thrown;
        }
        function ___cxa_find_matching_catch_4() {
          var thrown = exceptionLast;
          if (!thrown) {
            setTempRet0(0);
            return 0;
          }
          var info = new ExceptionInfo(thrown);
          info.set_adjusted_ptr(thrown);
          var thrownType = info.get_type();
          if (!thrownType) {
            setTempRet0(0);
            return thrown;
          }
          var typeArray = Array.prototype.slice.call(arguments);
          for (var i = 0; i < typeArray.length; i++) {
            var caughtType = typeArray[i];
            if (caughtType === 0 || caughtType === thrownType) {
              break;
            }
            var adjusted_ptr_addr = info.ptr + 16;
            if (___cxa_can_catch(caughtType, thrownType, adjusted_ptr_addr)) {
              setTempRet0(caughtType);
              return thrown;
            }
          }
          setTempRet0(thrownType);
          return thrown;
        }
        function ___cxa_throw(ptr, type, destructor) {
          var info = new ExceptionInfo(ptr);
          info.init(type, destructor);
          exceptionLast = ptr;
          uncaughtExceptionCount++;
          throw ptr;
        }
        var SYSCALLS = { varargs: void 0, get: function() {
          SYSCALLS.varargs += 4;
          var ret = HEAP32[SYSCALLS.varargs - 4 >> 2];
          return ret;
        }, getStr: function(ptr) {
          var ret = UTF8ToString(ptr);
          return ret;
        } };
        function ___syscall_fchownat(dirfd, path11, owner, group, flags) {
        }
        function ___syscall_symlink(target, linkpath) {
        }
        var structRegistrations = {};
        function runDestructors(destructors) {
          while (destructors.length) {
            var ptr = destructors.pop();
            var del = destructors.pop();
            del(ptr);
          }
        }
        function simpleReadValueFromPointer(pointer) {
          return this["fromWireType"](HEAPU32[pointer >> 2]);
        }
        var awaitingDependencies = {};
        var registeredTypes = {};
        var typeDependencies = {};
        var char_0 = 48;
        var char_9 = 57;
        function makeLegalFunctionName(name) {
          if (void 0 === name) {
            return "_unknown";
          }
          name = name.replace(/[^a-zA-Z0-9_]/g, "$");
          var f = name.charCodeAt(0);
          if (f >= char_0 && f <= char_9) {
            return "_" + name;
          }
          return name;
        }
        function createNamedFunction(name, body) {
          name = makeLegalFunctionName(name);
          return new Function("body", "return function " + name + '() {\n    "use strict";    return body.apply(this, arguments);\n};\n')(body);
        }
        function extendError(baseErrorType, errorName) {
          var errorClass = createNamedFunction(errorName, function(message) {
            this.name = errorName;
            this.message = message;
            var stack = new Error(message).stack;
            if (stack !== void 0) {
              this.stack = this.toString() + "\n" + stack.replace(/^Error(:[^\n]*)?\n/, "");
            }
          });
          errorClass.prototype = Object.create(baseErrorType.prototype);
          errorClass.prototype.constructor = errorClass;
          errorClass.prototype.toString = function() {
            if (this.message === void 0) {
              return this.name;
            } else {
              return this.name + ": " + this.message;
            }
          };
          return errorClass;
        }
        var InternalError = void 0;
        function throwInternalError(message) {
          throw new InternalError(message);
        }
        function whenDependentTypesAreResolved(myTypes, dependentTypes, getTypeConverters) {
          myTypes.forEach(function(type) {
            typeDependencies[type] = dependentTypes;
          });
          function onComplete(typeConverters2) {
            var myTypeConverters = getTypeConverters(typeConverters2);
            if (myTypeConverters.length !== myTypes.length) {
              throwInternalError("Mismatched type converter count");
            }
            for (var i = 0; i < myTypes.length; ++i) {
              registerType(myTypes[i], myTypeConverters[i]);
            }
          }
          var typeConverters = new Array(dependentTypes.length);
          var unregisteredTypes = [];
          var registered = 0;
          dependentTypes.forEach((dt, i) => {
            if (registeredTypes.hasOwnProperty(dt)) {
              typeConverters[i] = registeredTypes[dt];
            } else {
              unregisteredTypes.push(dt);
              if (!awaitingDependencies.hasOwnProperty(dt)) {
                awaitingDependencies[dt] = [];
              }
              awaitingDependencies[dt].push(() => {
                typeConverters[i] = registeredTypes[dt];
                ++registered;
                if (registered === unregisteredTypes.length) {
                  onComplete(typeConverters);
                }
              });
            }
          });
          if (0 === unregisteredTypes.length) {
            onComplete(typeConverters);
          }
        }
        function __embind_finalize_value_object(structType) {
          var reg = structRegistrations[structType];
          delete structRegistrations[structType];
          var rawConstructor = reg.rawConstructor;
          var rawDestructor = reg.rawDestructor;
          var fieldRecords = reg.fields;
          var fieldTypes = fieldRecords.map((field) => field.getterReturnType).concat(fieldRecords.map((field) => field.setterArgumentType));
          whenDependentTypesAreResolved([structType], fieldTypes, (fieldTypes2) => {
            var fields = {};
            fieldRecords.forEach((field, i) => {
              var fieldName = field.fieldName;
              var getterReturnType = fieldTypes2[i];
              var getter = field.getter;
              var getterContext = field.getterContext;
              var setterArgumentType = fieldTypes2[i + fieldRecords.length];
              var setter = field.setter;
              var setterContext = field.setterContext;
              fields[fieldName] = { read: (ptr) => {
                return getterReturnType["fromWireType"](getter(getterContext, ptr));
              }, write: (ptr, o) => {
                var destructors = [];
                setter(setterContext, ptr, setterArgumentType["toWireType"](destructors, o));
                runDestructors(destructors);
              } };
            });
            return [{ name: reg.name, "fromWireType": function(ptr) {
              var rv = {};
              for (var i in fields) {
                rv[i] = fields[i].read(ptr);
              }
              rawDestructor(ptr);
              return rv;
            }, "toWireType": function(destructors, o) {
              for (var fieldName in fields) {
                if (!(fieldName in o)) {
                  throw new TypeError('Missing field:  "' + fieldName + '"');
                }
              }
              var ptr = rawConstructor();
              for (fieldName in fields) {
                fields[fieldName].write(ptr, o[fieldName]);
              }
              if (destructors !== null) {
                destructors.push(rawDestructor, ptr);
              }
              return ptr;
            }, "argPackAdvance": 8, "readValueFromPointer": simpleReadValueFromPointer, destructorFunction: rawDestructor }];
          });
        }
        function __embind_register_bigint(primitiveType, name, size, minRange, maxRange) {
        }
        function getShiftFromSize(size) {
          switch (size) {
            case 1:
              return 0;
            case 2:
              return 1;
            case 4:
              return 2;
            case 8:
              return 3;
            default:
              throw new TypeError("Unknown type size: " + size);
          }
        }
        function embind_init_charCodes() {
          var codes = new Array(256);
          for (var i = 0; i < 256; ++i) {
            codes[i] = String.fromCharCode(i);
          }
          embind_charCodes = codes;
        }
        var embind_charCodes = void 0;
        function readLatin1String(ptr) {
          var ret = "";
          var c = ptr;
          while (HEAPU8[c]) {
            ret += embind_charCodes[HEAPU8[c++]];
          }
          return ret;
        }
        var BindingError = void 0;
        function throwBindingError(message) {
          throw new BindingError(message);
        }
        function registerType(rawType, registeredInstance, options = {}) {
          if (!("argPackAdvance" in registeredInstance)) {
            throw new TypeError("registerType registeredInstance requires argPackAdvance");
          }
          var name = registeredInstance.name;
          if (!rawType) {
            throwBindingError('type "' + name + '" must have a positive integer typeid pointer');
          }
          if (registeredTypes.hasOwnProperty(rawType)) {
            if (options.ignoreDuplicateRegistrations) {
              return;
            } else {
              throwBindingError("Cannot register type '" + name + "' twice");
            }
          }
          registeredTypes[rawType] = registeredInstance;
          delete typeDependencies[rawType];
          if (awaitingDependencies.hasOwnProperty(rawType)) {
            var callbacks = awaitingDependencies[rawType];
            delete awaitingDependencies[rawType];
            callbacks.forEach((cb) => cb());
          }
        }
        function __embind_register_bool(rawType, name, size, trueValue, falseValue) {
          var shift = getShiftFromSize(size);
          name = readLatin1String(name);
          registerType(rawType, { name, "fromWireType": function(wt) {
            return !!wt;
          }, "toWireType": function(destructors, o) {
            return o ? trueValue : falseValue;
          }, "argPackAdvance": 8, "readValueFromPointer": function(pointer) {
            var heap;
            if (size === 1) {
              heap = HEAP8;
            } else if (size === 2) {
              heap = HEAP16;
            } else if (size === 4) {
              heap = HEAP32;
            } else {
              throw new TypeError("Unknown boolean type size: " + name);
            }
            return this["fromWireType"](heap[pointer >> shift]);
          }, destructorFunction: null });
        }
        function ClassHandle_isAliasOf(other) {
          if (!(this instanceof ClassHandle)) {
            return false;
          }
          if (!(other instanceof ClassHandle)) {
            return false;
          }
          var leftClass = this.$$.ptrType.registeredClass;
          var left = this.$$.ptr;
          var rightClass = other.$$.ptrType.registeredClass;
          var right = other.$$.ptr;
          while (leftClass.baseClass) {
            left = leftClass.upcast(left);
            leftClass = leftClass.baseClass;
          }
          while (rightClass.baseClass) {
            right = rightClass.upcast(right);
            rightClass = rightClass.baseClass;
          }
          return leftClass === rightClass && left === right;
        }
        function shallowCopyInternalPointer(o) {
          return { count: o.count, deleteScheduled: o.deleteScheduled, preservePointerOnDelete: o.preservePointerOnDelete, ptr: o.ptr, ptrType: o.ptrType, smartPtr: o.smartPtr, smartPtrType: o.smartPtrType };
        }
        function throwInstanceAlreadyDeleted(obj) {
          function getInstanceTypeName(handle) {
            return handle.$$.ptrType.registeredClass.name;
          }
          throwBindingError(getInstanceTypeName(obj) + " instance already deleted");
        }
        var finalizationRegistry = false;
        function detachFinalizer(handle) {
        }
        function runDestructor($$) {
          if ($$.smartPtr) {
            $$.smartPtrType.rawDestructor($$.smartPtr);
          } else {
            $$.ptrType.registeredClass.rawDestructor($$.ptr);
          }
        }
        function releaseClassHandle($$) {
          $$.count.value -= 1;
          var toDelete = 0 === $$.count.value;
          if (toDelete) {
            runDestructor($$);
          }
        }
        function downcastPointer(ptr, ptrClass, desiredClass) {
          if (ptrClass === desiredClass) {
            return ptr;
          }
          if (void 0 === desiredClass.baseClass) {
            return null;
          }
          var rv = downcastPointer(ptr, ptrClass, desiredClass.baseClass);
          if (rv === null) {
            return null;
          }
          return desiredClass.downcast(rv);
        }
        var registeredPointers = {};
        function getInheritedInstanceCount() {
          return Object.keys(registeredInstances).length;
        }
        function getLiveInheritedInstances() {
          var rv = [];
          for (var k in registeredInstances) {
            if (registeredInstances.hasOwnProperty(k)) {
              rv.push(registeredInstances[k]);
            }
          }
          return rv;
        }
        var deletionQueue = [];
        function flushPendingDeletes() {
          while (deletionQueue.length) {
            var obj = deletionQueue.pop();
            obj.$$.deleteScheduled = false;
            obj["delete"]();
          }
        }
        var delayFunction = void 0;
        function setDelayFunction(fn) {
          delayFunction = fn;
          if (deletionQueue.length && delayFunction) {
            delayFunction(flushPendingDeletes);
          }
        }
        function init_embind() {
          Module2["getInheritedInstanceCount"] = getInheritedInstanceCount;
          Module2["getLiveInheritedInstances"] = getLiveInheritedInstances;
          Module2["flushPendingDeletes"] = flushPendingDeletes;
          Module2["setDelayFunction"] = setDelayFunction;
        }
        var registeredInstances = {};
        function getBasestPointer(class_, ptr) {
          if (ptr === void 0) {
            throwBindingError("ptr should not be undefined");
          }
          while (class_.baseClass) {
            ptr = class_.upcast(ptr);
            class_ = class_.baseClass;
          }
          return ptr;
        }
        function getInheritedInstance(class_, ptr) {
          ptr = getBasestPointer(class_, ptr);
          return registeredInstances[ptr];
        }
        function makeClassHandle(prototype, record) {
          if (!record.ptrType || !record.ptr) {
            throwInternalError("makeClassHandle requires ptr and ptrType");
          }
          var hasSmartPtrType = !!record.smartPtrType;
          var hasSmartPtr = !!record.smartPtr;
          if (hasSmartPtrType !== hasSmartPtr) {
            throwInternalError("Both smartPtrType and smartPtr must be specified");
          }
          record.count = { value: 1 };
          return attachFinalizer(Object.create(prototype, { $$: { value: record } }));
        }
        function RegisteredPointer_fromWireType(ptr) {
          var rawPointer = this.getPointee(ptr);
          if (!rawPointer) {
            this.destructor(ptr);
            return null;
          }
          var registeredInstance = getInheritedInstance(this.registeredClass, rawPointer);
          if (void 0 !== registeredInstance) {
            if (0 === registeredInstance.$$.count.value) {
              registeredInstance.$$.ptr = rawPointer;
              registeredInstance.$$.smartPtr = ptr;
              return registeredInstance["clone"]();
            } else {
              var rv = registeredInstance["clone"]();
              this.destructor(ptr);
              return rv;
            }
          }
          function makeDefaultHandle() {
            if (this.isSmartPointer) {
              return makeClassHandle(this.registeredClass.instancePrototype, { ptrType: this.pointeeType, ptr: rawPointer, smartPtrType: this, smartPtr: ptr });
            } else {
              return makeClassHandle(this.registeredClass.instancePrototype, { ptrType: this, ptr });
            }
          }
          var actualType = this.registeredClass.getActualType(rawPointer);
          var registeredPointerRecord = registeredPointers[actualType];
          if (!registeredPointerRecord) {
            return makeDefaultHandle.call(this);
          }
          var toType;
          if (this.isConst) {
            toType = registeredPointerRecord.constPointerType;
          } else {
            toType = registeredPointerRecord.pointerType;
          }
          var dp = downcastPointer(rawPointer, this.registeredClass, toType.registeredClass);
          if (dp === null) {
            return makeDefaultHandle.call(this);
          }
          if (this.isSmartPointer) {
            return makeClassHandle(toType.registeredClass.instancePrototype, { ptrType: toType, ptr: dp, smartPtrType: this, smartPtr: ptr });
          } else {
            return makeClassHandle(toType.registeredClass.instancePrototype, { ptrType: toType, ptr: dp });
          }
        }
        function attachFinalizer(handle) {
          if ("undefined" === typeof FinalizationRegistry) {
            attachFinalizer = (handle2) => handle2;
            return handle;
          }
          finalizationRegistry = new FinalizationRegistry((info) => {
            releaseClassHandle(info.$$);
          });
          attachFinalizer = (handle2) => {
            var $$ = handle2.$$;
            var hasSmartPtr = !!$$.smartPtr;
            if (hasSmartPtr) {
              var info = { $$ };
              finalizationRegistry.register(handle2, info, handle2);
            }
            return handle2;
          };
          detachFinalizer = (handle2) => finalizationRegistry.unregister(handle2);
          return attachFinalizer(handle);
        }
        function ClassHandle_clone() {
          if (!this.$$.ptr) {
            throwInstanceAlreadyDeleted(this);
          }
          if (this.$$.preservePointerOnDelete) {
            this.$$.count.value += 1;
            return this;
          } else {
            var clone = attachFinalizer(Object.create(Object.getPrototypeOf(this), { $$: { value: shallowCopyInternalPointer(this.$$) } }));
            clone.$$.count.value += 1;
            clone.$$.deleteScheduled = false;
            return clone;
          }
        }
        function ClassHandle_delete() {
          if (!this.$$.ptr) {
            throwInstanceAlreadyDeleted(this);
          }
          if (this.$$.deleteScheduled && !this.$$.preservePointerOnDelete) {
            throwBindingError("Object already scheduled for deletion");
          }
          detachFinalizer(this);
          releaseClassHandle(this.$$);
          if (!this.$$.preservePointerOnDelete) {
            this.$$.smartPtr = void 0;
            this.$$.ptr = void 0;
          }
        }
        function ClassHandle_isDeleted() {
          return !this.$$.ptr;
        }
        function ClassHandle_deleteLater() {
          if (!this.$$.ptr) {
            throwInstanceAlreadyDeleted(this);
          }
          if (this.$$.deleteScheduled && !this.$$.preservePointerOnDelete) {
            throwBindingError("Object already scheduled for deletion");
          }
          deletionQueue.push(this);
          if (deletionQueue.length === 1 && delayFunction) {
            delayFunction(flushPendingDeletes);
          }
          this.$$.deleteScheduled = true;
          return this;
        }
        function init_ClassHandle() {
          ClassHandle.prototype["isAliasOf"] = ClassHandle_isAliasOf;
          ClassHandle.prototype["clone"] = ClassHandle_clone;
          ClassHandle.prototype["delete"] = ClassHandle_delete;
          ClassHandle.prototype["isDeleted"] = ClassHandle_isDeleted;
          ClassHandle.prototype["deleteLater"] = ClassHandle_deleteLater;
        }
        function ClassHandle() {
        }
        function ensureOverloadTable(proto, methodName, humanName) {
          if (void 0 === proto[methodName].overloadTable) {
            var prevFunc = proto[methodName];
            proto[methodName] = function() {
              if (!proto[methodName].overloadTable.hasOwnProperty(arguments.length)) {
                throwBindingError("Function '" + humanName + "' called with an invalid number of arguments (" + arguments.length + ") - expects one of (" + proto[methodName].overloadTable + ")!");
              }
              return proto[methodName].overloadTable[arguments.length].apply(this, arguments);
            };
            proto[methodName].overloadTable = [];
            proto[methodName].overloadTable[prevFunc.argCount] = prevFunc;
          }
        }
        function exposePublicSymbol(name, value, numArguments) {
          if (Module2.hasOwnProperty(name)) {
            if (void 0 === numArguments || void 0 !== Module2[name].overloadTable && void 0 !== Module2[name].overloadTable[numArguments]) {
              throwBindingError("Cannot register public name '" + name + "' twice");
            }
            ensureOverloadTable(Module2, name, name);
            if (Module2.hasOwnProperty(numArguments)) {
              throwBindingError("Cannot register multiple overloads of a function with the same number of arguments (" + numArguments + ")!");
            }
            Module2[name].overloadTable[numArguments] = value;
          } else {
            Module2[name] = value;
            if (void 0 !== numArguments) {
              Module2[name].numArguments = numArguments;
            }
          }
        }
        function RegisteredClass(name, constructor, instancePrototype, rawDestructor, baseClass, getActualType, upcast, downcast) {
          this.name = name;
          this.constructor = constructor;
          this.instancePrototype = instancePrototype;
          this.rawDestructor = rawDestructor;
          this.baseClass = baseClass;
          this.getActualType = getActualType;
          this.upcast = upcast;
          this.downcast = downcast;
          this.pureVirtualFunctions = [];
        }
        function upcastPointer(ptr, ptrClass, desiredClass) {
          while (ptrClass !== desiredClass) {
            if (!ptrClass.upcast) {
              throwBindingError("Expected null or instance of " + desiredClass.name + ", got an instance of " + ptrClass.name);
            }
            ptr = ptrClass.upcast(ptr);
            ptrClass = ptrClass.baseClass;
          }
          return ptr;
        }
        function constNoSmartPtrRawPointerToWireType(destructors, handle) {
          if (handle === null) {
            if (this.isReference) {
              throwBindingError("null is not a valid " + this.name);
            }
            return 0;
          }
          if (!handle.$$) {
            throwBindingError('Cannot pass "' + _embind_repr(handle) + '" as a ' + this.name);
          }
          if (!handle.$$.ptr) {
            throwBindingError("Cannot pass deleted object as a pointer of type " + this.name);
          }
          var handleClass = handle.$$.ptrType.registeredClass;
          var ptr = upcastPointer(handle.$$.ptr, handleClass, this.registeredClass);
          return ptr;
        }
        function genericPointerToWireType(destructors, handle) {
          var ptr;
          if (handle === null) {
            if (this.isReference) {
              throwBindingError("null is not a valid " + this.name);
            }
            if (this.isSmartPointer) {
              ptr = this.rawConstructor();
              if (destructors !== null) {
                destructors.push(this.rawDestructor, ptr);
              }
              return ptr;
            } else {
              return 0;
            }
          }
          if (!handle.$$) {
            throwBindingError('Cannot pass "' + _embind_repr(handle) + '" as a ' + this.name);
          }
          if (!handle.$$.ptr) {
            throwBindingError("Cannot pass deleted object as a pointer of type " + this.name);
          }
          if (!this.isConst && handle.$$.ptrType.isConst) {
            throwBindingError("Cannot convert argument of type " + (handle.$$.smartPtrType ? handle.$$.smartPtrType.name : handle.$$.ptrType.name) + " to parameter type " + this.name);
          }
          var handleClass = handle.$$.ptrType.registeredClass;
          ptr = upcastPointer(handle.$$.ptr, handleClass, this.registeredClass);
          if (this.isSmartPointer) {
            if (void 0 === handle.$$.smartPtr) {
              throwBindingError("Passing raw pointer to smart pointer is illegal");
            }
            switch (this.sharingPolicy) {
              case 0:
                if (handle.$$.smartPtrType === this) {
                  ptr = handle.$$.smartPtr;
                } else {
                  throwBindingError("Cannot convert argument of type " + (handle.$$.smartPtrType ? handle.$$.smartPtrType.name : handle.$$.ptrType.name) + " to parameter type " + this.name);
                }
                break;
              case 1:
                ptr = handle.$$.smartPtr;
                break;
              case 2:
                if (handle.$$.smartPtrType === this) {
                  ptr = handle.$$.smartPtr;
                } else {
                  var clonedHandle = handle["clone"]();
                  ptr = this.rawShare(ptr, Emval.toHandle(function() {
                    clonedHandle["delete"]();
                  }));
                  if (destructors !== null) {
                    destructors.push(this.rawDestructor, ptr);
                  }
                }
                break;
              default:
                throwBindingError("Unsupporting sharing policy");
            }
          }
          return ptr;
        }
        function nonConstNoSmartPtrRawPointerToWireType(destructors, handle) {
          if (handle === null) {
            if (this.isReference) {
              throwBindingError("null is not a valid " + this.name);
            }
            return 0;
          }
          if (!handle.$$) {
            throwBindingError('Cannot pass "' + _embind_repr(handle) + '" as a ' + this.name);
          }
          if (!handle.$$.ptr) {
            throwBindingError("Cannot pass deleted object as a pointer of type " + this.name);
          }
          if (handle.$$.ptrType.isConst) {
            throwBindingError("Cannot convert argument of type " + handle.$$.ptrType.name + " to parameter type " + this.name);
          }
          var handleClass = handle.$$.ptrType.registeredClass;
          var ptr = upcastPointer(handle.$$.ptr, handleClass, this.registeredClass);
          return ptr;
        }
        function RegisteredPointer_getPointee(ptr) {
          if (this.rawGetPointee) {
            ptr = this.rawGetPointee(ptr);
          }
          return ptr;
        }
        function RegisteredPointer_destructor(ptr) {
          if (this.rawDestructor) {
            this.rawDestructor(ptr);
          }
        }
        function RegisteredPointer_deleteObject(handle) {
          if (handle !== null) {
            handle["delete"]();
          }
        }
        function init_RegisteredPointer() {
          RegisteredPointer.prototype.getPointee = RegisteredPointer_getPointee;
          RegisteredPointer.prototype.destructor = RegisteredPointer_destructor;
          RegisteredPointer.prototype["argPackAdvance"] = 8;
          RegisteredPointer.prototype["readValueFromPointer"] = simpleReadValueFromPointer;
          RegisteredPointer.prototype["deleteObject"] = RegisteredPointer_deleteObject;
          RegisteredPointer.prototype["fromWireType"] = RegisteredPointer_fromWireType;
        }
        function RegisteredPointer(name, registeredClass, isReference, isConst, isSmartPointer, pointeeType, sharingPolicy, rawGetPointee, rawConstructor, rawShare, rawDestructor) {
          this.name = name;
          this.registeredClass = registeredClass;
          this.isReference = isReference;
          this.isConst = isConst;
          this.isSmartPointer = isSmartPointer;
          this.pointeeType = pointeeType;
          this.sharingPolicy = sharingPolicy;
          this.rawGetPointee = rawGetPointee;
          this.rawConstructor = rawConstructor;
          this.rawShare = rawShare;
          this.rawDestructor = rawDestructor;
          if (!isSmartPointer && registeredClass.baseClass === void 0) {
            if (isConst) {
              this["toWireType"] = constNoSmartPtrRawPointerToWireType;
              this.destructorFunction = null;
            } else {
              this["toWireType"] = nonConstNoSmartPtrRawPointerToWireType;
              this.destructorFunction = null;
            }
          } else {
            this["toWireType"] = genericPointerToWireType;
          }
        }
        function replacePublicSymbol(name, value, numArguments) {
          if (!Module2.hasOwnProperty(name)) {
            throwInternalError("Replacing nonexistant public symbol");
          }
          if (void 0 !== Module2[name].overloadTable && void 0 !== numArguments) {
            Module2[name].overloadTable[numArguments] = value;
          } else {
            Module2[name] = value;
            Module2[name].argCount = numArguments;
          }
        }
        function dynCallLegacy(sig, ptr, args) {
          var f = Module2["dynCall_" + sig];
          return args && args.length ? f.apply(null, [ptr].concat(args)) : f.call(null, ptr);
        }
        function dynCall(sig, ptr, args) {
          if (sig.includes("j")) {
            return dynCallLegacy(sig, ptr, args);
          }
          return getWasmTableEntry(ptr).apply(null, args);
        }
        function getDynCaller(sig, ptr) {
          var argCache = [];
          return function() {
            argCache.length = 0;
            Object.assign(argCache, arguments);
            return dynCall(sig, ptr, argCache);
          };
        }
        function embind__requireFunction(signature, rawFunction) {
          signature = readLatin1String(signature);
          function makeDynCaller() {
            if (signature.includes("j")) {
              return getDynCaller(signature, rawFunction);
            }
            return getWasmTableEntry(rawFunction);
          }
          var fp = makeDynCaller();
          if (typeof fp != "function") {
            throwBindingError("unknown function pointer with signature " + signature + ": " + rawFunction);
          }
          return fp;
        }
        var UnboundTypeError = void 0;
        function getTypeName(type) {
          var ptr = ___getTypeName(type);
          var rv = readLatin1String(ptr);
          _free(ptr);
          return rv;
        }
        function throwUnboundTypeError(message, types) {
          var unboundTypes = [];
          var seen = {};
          function visit(type) {
            if (seen[type]) {
              return;
            }
            if (registeredTypes[type]) {
              return;
            }
            if (typeDependencies[type]) {
              typeDependencies[type].forEach(visit);
              return;
            }
            unboundTypes.push(type);
            seen[type] = true;
          }
          types.forEach(visit);
          throw new UnboundTypeError(message + ": " + unboundTypes.map(getTypeName).join([", "]));
        }
        function __embind_register_class(rawType, rawPointerType, rawConstPointerType, baseClassRawType, getActualTypeSignature, getActualType, upcastSignature, upcast, downcastSignature, downcast, name, destructorSignature, rawDestructor) {
          name = readLatin1String(name);
          getActualType = embind__requireFunction(getActualTypeSignature, getActualType);
          if (upcast) {
            upcast = embind__requireFunction(upcastSignature, upcast);
          }
          if (downcast) {
            downcast = embind__requireFunction(downcastSignature, downcast);
          }
          rawDestructor = embind__requireFunction(destructorSignature, rawDestructor);
          var legalFunctionName = makeLegalFunctionName(name);
          exposePublicSymbol(legalFunctionName, function() {
            throwUnboundTypeError("Cannot construct " + name + " due to unbound types", [baseClassRawType]);
          });
          whenDependentTypesAreResolved([rawType, rawPointerType, rawConstPointerType], baseClassRawType ? [baseClassRawType] : [], function(base) {
            base = base[0];
            var baseClass;
            var basePrototype;
            if (baseClassRawType) {
              baseClass = base.registeredClass;
              basePrototype = baseClass.instancePrototype;
            } else {
              basePrototype = ClassHandle.prototype;
            }
            var constructor = createNamedFunction(legalFunctionName, function() {
              if (Object.getPrototypeOf(this) !== instancePrototype) {
                throw new BindingError("Use 'new' to construct " + name);
              }
              if (void 0 === registeredClass.constructor_body) {
                throw new BindingError(name + " has no accessible constructor");
              }
              var body = registeredClass.constructor_body[arguments.length];
              if (void 0 === body) {
                throw new BindingError("Tried to invoke ctor of " + name + " with invalid number of parameters (" + arguments.length + ") - expected (" + Object.keys(registeredClass.constructor_body).toString() + ") parameters instead!");
              }
              return body.apply(this, arguments);
            });
            var instancePrototype = Object.create(basePrototype, { constructor: { value: constructor } });
            constructor.prototype = instancePrototype;
            var registeredClass = new RegisteredClass(name, constructor, instancePrototype, rawDestructor, baseClass, getActualType, upcast, downcast);
            var referenceConverter = new RegisteredPointer(name, registeredClass, true, false, false);
            var pointerConverter = new RegisteredPointer(name + "*", registeredClass, false, false, false);
            var constPointerConverter = new RegisteredPointer(name + " const*", registeredClass, false, true, false);
            registeredPointers[rawType] = { pointerType: pointerConverter, constPointerType: constPointerConverter };
            replacePublicSymbol(legalFunctionName, constructor);
            return [referenceConverter, pointerConverter, constPointerConverter];
          });
        }
        function heap32VectorToArray(count, firstElement) {
          var array = [];
          for (var i = 0; i < count; i++) {
            array.push(HEAP32[(firstElement >> 2) + i]);
          }
          return array;
        }
        function __embind_register_class_constructor(rawClassType, argCount, rawArgTypesAddr, invokerSignature, invoker, rawConstructor) {
          assert(argCount > 0);
          var rawArgTypes = heap32VectorToArray(argCount, rawArgTypesAddr);
          invoker = embind__requireFunction(invokerSignature, invoker);
          whenDependentTypesAreResolved([], [rawClassType], function(classType) {
            classType = classType[0];
            var humanName = "constructor " + classType.name;
            if (void 0 === classType.registeredClass.constructor_body) {
              classType.registeredClass.constructor_body = [];
            }
            if (void 0 !== classType.registeredClass.constructor_body[argCount - 1]) {
              throw new BindingError("Cannot register multiple constructors with identical number of parameters (" + (argCount - 1) + ") for class '" + classType.name + "'! Overload resolution is currently only performed using the parameter count, not actual type info!");
            }
            classType.registeredClass.constructor_body[argCount - 1] = () => {
              throwUnboundTypeError("Cannot construct " + classType.name + " due to unbound types", rawArgTypes);
            };
            whenDependentTypesAreResolved([], rawArgTypes, function(argTypes) {
              argTypes.splice(1, 0, null);
              classType.registeredClass.constructor_body[argCount - 1] = craftInvokerFunction(humanName, argTypes, null, invoker, rawConstructor);
              return [];
            });
            return [];
          });
        }
        function new_(constructor, argumentList) {
          if (!(constructor instanceof Function)) {
            throw new TypeError("new_ called with constructor type " + typeof constructor + " which is not a function");
          }
          var dummy = createNamedFunction(constructor.name || "unknownFunctionName", function() {
          });
          dummy.prototype = constructor.prototype;
          var obj = new dummy();
          var r = constructor.apply(obj, argumentList);
          return r instanceof Object ? r : obj;
        }
        function craftInvokerFunction(humanName, argTypes, classType, cppInvokerFunc, cppTargetFunc) {
          var argCount = argTypes.length;
          if (argCount < 2) {
            throwBindingError("argTypes array size mismatch! Must at least get return value and 'this' types!");
          }
          var isClassMethodFunc = argTypes[1] !== null && classType !== null;
          var needsDestructorStack = false;
          for (var i = 1; i < argTypes.length; ++i) {
            if (argTypes[i] !== null && argTypes[i].destructorFunction === void 0) {
              needsDestructorStack = true;
              break;
            }
          }
          var returns = argTypes[0].name !== "void";
          var argsList = "";
          var argsListWired = "";
          for (var i = 0; i < argCount - 2; ++i) {
            argsList += (i !== 0 ? ", " : "") + "arg" + i;
            argsListWired += (i !== 0 ? ", " : "") + "arg" + i + "Wired";
          }
          var invokerFnBody = "return function " + makeLegalFunctionName(humanName) + "(" + argsList + ") {\nif (arguments.length !== " + (argCount - 2) + ") {\nthrowBindingError('function " + humanName + " called with ' + arguments.length + ' arguments, expected " + (argCount - 2) + " args!');\n}\n";
          if (needsDestructorStack) {
            invokerFnBody += "var destructors = [];\n";
          }
          var dtorStack = needsDestructorStack ? "destructors" : "null";
          var args1 = ["throwBindingError", "invoker", "fn", "runDestructors", "retType", "classParam"];
          var args2 = [throwBindingError, cppInvokerFunc, cppTargetFunc, runDestructors, argTypes[0], argTypes[1]];
          if (isClassMethodFunc) {
            invokerFnBody += "var thisWired = classParam.toWireType(" + dtorStack + ", this);\n";
          }
          for (var i = 0; i < argCount - 2; ++i) {
            invokerFnBody += "var arg" + i + "Wired = argType" + i + ".toWireType(" + dtorStack + ", arg" + i + "); // " + argTypes[i + 2].name + "\n";
            args1.push("argType" + i);
            args2.push(argTypes[i + 2]);
          }
          if (isClassMethodFunc) {
            argsListWired = "thisWired" + (argsListWired.length > 0 ? ", " : "") + argsListWired;
          }
          invokerFnBody += (returns ? "var rv = " : "") + "invoker(fn" + (argsListWired.length > 0 ? ", " : "") + argsListWired + ");\n";
          if (needsDestructorStack) {
            invokerFnBody += "runDestructors(destructors);\n";
          } else {
            for (var i = isClassMethodFunc ? 1 : 2; i < argTypes.length; ++i) {
              var paramName = i === 1 ? "thisWired" : "arg" + (i - 2) + "Wired";
              if (argTypes[i].destructorFunction !== null) {
                invokerFnBody += paramName + "_dtor(" + paramName + "); // " + argTypes[i].name + "\n";
                args1.push(paramName + "_dtor");
                args2.push(argTypes[i].destructorFunction);
              }
            }
          }
          if (returns) {
            invokerFnBody += "var ret = retType.fromWireType(rv);\nreturn ret;\n";
          } else {
          }
          invokerFnBody += "}\n";
          args1.push(invokerFnBody);
          var invokerFunction = new_(Function, args1).apply(null, args2);
          return invokerFunction;
        }
        function __embind_register_class_function(rawClassType, methodName, argCount, rawArgTypesAddr, invokerSignature, rawInvoker, context, isPureVirtual) {
          var rawArgTypes = heap32VectorToArray(argCount, rawArgTypesAddr);
          methodName = readLatin1String(methodName);
          rawInvoker = embind__requireFunction(invokerSignature, rawInvoker);
          whenDependentTypesAreResolved([], [rawClassType], function(classType) {
            classType = classType[0];
            var humanName = classType.name + "." + methodName;
            if (methodName.startsWith("@@")) {
              methodName = Symbol[methodName.substring(2)];
            }
            if (isPureVirtual) {
              classType.registeredClass.pureVirtualFunctions.push(methodName);
            }
            function unboundTypesHandler() {
              throwUnboundTypeError("Cannot call " + humanName + " due to unbound types", rawArgTypes);
            }
            var proto = classType.registeredClass.instancePrototype;
            var method = proto[methodName];
            if (void 0 === method || void 0 === method.overloadTable && method.className !== classType.name && method.argCount === argCount - 2) {
              unboundTypesHandler.argCount = argCount - 2;
              unboundTypesHandler.className = classType.name;
              proto[methodName] = unboundTypesHandler;
            } else {
              ensureOverloadTable(proto, methodName, humanName);
              proto[methodName].overloadTable[argCount - 2] = unboundTypesHandler;
            }
            whenDependentTypesAreResolved([], rawArgTypes, function(argTypes) {
              var memberFunction = craftInvokerFunction(humanName, argTypes, classType, rawInvoker, context);
              if (void 0 === proto[methodName].overloadTable) {
                memberFunction.argCount = argCount - 2;
                proto[methodName] = memberFunction;
              } else {
                proto[methodName].overloadTable[argCount - 2] = memberFunction;
              }
              return [];
            });
            return [];
          });
        }
        var emval_free_list = [];
        var emval_handle_array = [{}, { value: void 0 }, { value: null }, { value: true }, { value: false }];
        function __emval_decref(handle) {
          if (handle > 4 && 0 === --emval_handle_array[handle].refcount) {
            emval_handle_array[handle] = void 0;
            emval_free_list.push(handle);
          }
        }
        function count_emval_handles() {
          var count = 0;
          for (var i = 5; i < emval_handle_array.length; ++i) {
            if (emval_handle_array[i] !== void 0) {
              ++count;
            }
          }
          return count;
        }
        function get_first_emval() {
          for (var i = 5; i < emval_handle_array.length; ++i) {
            if (emval_handle_array[i] !== void 0) {
              return emval_handle_array[i];
            }
          }
          return null;
        }
        function init_emval() {
          Module2["count_emval_handles"] = count_emval_handles;
          Module2["get_first_emval"] = get_first_emval;
        }
        var Emval = { toValue: (handle) => {
          if (!handle) {
            throwBindingError("Cannot use deleted val. handle = " + handle);
          }
          return emval_handle_array[handle].value;
        }, toHandle: (value) => {
          switch (value) {
            case void 0:
              return 1;
            case null:
              return 2;
            case true:
              return 3;
            case false:
              return 4;
            default: {
              var handle = emval_free_list.length ? emval_free_list.pop() : emval_handle_array.length;
              emval_handle_array[handle] = { refcount: 1, value };
              return handle;
            }
          }
        } };
        function __embind_register_emval(rawType, name) {
          name = readLatin1String(name);
          registerType(rawType, { name, "fromWireType": function(handle) {
            var rv = Emval.toValue(handle);
            __emval_decref(handle);
            return rv;
          }, "toWireType": function(destructors, value) {
            return Emval.toHandle(value);
          }, "argPackAdvance": 8, "readValueFromPointer": simpleReadValueFromPointer, destructorFunction: null });
        }
        function _embind_repr(v) {
          if (v === null) {
            return "null";
          }
          var t = typeof v;
          if (t === "object" || t === "array" || t === "function") {
            return v.toString();
          } else {
            return "" + v;
          }
        }
        function floatReadValueFromPointer(name, shift) {
          switch (shift) {
            case 2:
              return function(pointer) {
                return this["fromWireType"](HEAPF32[pointer >> 2]);
              };
            case 3:
              return function(pointer) {
                return this["fromWireType"](HEAPF64[pointer >> 3]);
              };
            default:
              throw new TypeError("Unknown float type: " + name);
          }
        }
        function __embind_register_float(rawType, name, size) {
          var shift = getShiftFromSize(size);
          name = readLatin1String(name);
          registerType(rawType, { name, "fromWireType": function(value) {
            return value;
          }, "toWireType": function(destructors, value) {
            return value;
          }, "argPackAdvance": 8, "readValueFromPointer": floatReadValueFromPointer(name, shift), destructorFunction: null });
        }
        function integerReadValueFromPointer(name, shift, signed) {
          switch (shift) {
            case 0:
              return signed ? function readS8FromPointer(pointer) {
                return HEAP8[pointer];
              } : function readU8FromPointer(pointer) {
                return HEAPU8[pointer];
              };
            case 1:
              return signed ? function readS16FromPointer(pointer) {
                return HEAP16[pointer >> 1];
              } : function readU16FromPointer(pointer) {
                return HEAPU16[pointer >> 1];
              };
            case 2:
              return signed ? function readS32FromPointer(pointer) {
                return HEAP32[pointer >> 2];
              } : function readU32FromPointer(pointer) {
                return HEAPU32[pointer >> 2];
              };
            default:
              throw new TypeError("Unknown integer type: " + name);
          }
        }
        function __embind_register_integer(primitiveType, name, size, minRange, maxRange) {
          name = readLatin1String(name);
          if (maxRange === -1) {
            maxRange = 4294967295;
          }
          var shift = getShiftFromSize(size);
          var fromWireType = (value) => value;
          if (minRange === 0) {
            var bitshift = 32 - 8 * size;
            fromWireType = (value) => value << bitshift >>> bitshift;
          }
          var isUnsignedType = name.includes("unsigned");
          var checkAssertions = (value, toTypeName) => {
          };
          var toWireType;
          if (isUnsignedType) {
            toWireType = function(destructors, value) {
              checkAssertions(value, this.name);
              return value >>> 0;
            };
          } else {
            toWireType = function(destructors, value) {
              checkAssertions(value, this.name);
              return value;
            };
          }
          registerType(primitiveType, { name, "fromWireType": fromWireType, "toWireType": toWireType, "argPackAdvance": 8, "readValueFromPointer": integerReadValueFromPointer(name, shift, minRange !== 0), destructorFunction: null });
        }
        function __embind_register_memory_view(rawType, dataTypeIndex, name) {
          var typeMapping = [Int8Array, Uint8Array, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array];
          var TA = typeMapping[dataTypeIndex];
          function decodeMemoryView(handle) {
            handle = handle >> 2;
            var heap = HEAPU32;
            var size = heap[handle];
            var data = heap[handle + 1];
            return new TA(buffer, data, size);
          }
          name = readLatin1String(name);
          registerType(rawType, { name, "fromWireType": decodeMemoryView, "argPackAdvance": 8, "readValueFromPointer": decodeMemoryView }, { ignoreDuplicateRegistrations: true });
        }
        function __embind_register_std_string(rawType, name) {
          name = readLatin1String(name);
          var stdStringIsUTF8 = name === "std::string";
          registerType(rawType, { name, "fromWireType": function(value) {
            var length = HEAPU32[value >> 2];
            var str;
            if (stdStringIsUTF8) {
              var decodeStartPtr = value + 4;
              for (var i = 0; i <= length; ++i) {
                var currentBytePtr = value + 4 + i;
                if (i == length || HEAPU8[currentBytePtr] == 0) {
                  var maxRead = currentBytePtr - decodeStartPtr;
                  var stringSegment = UTF8ToString(decodeStartPtr, maxRead);
                  if (str === void 0) {
                    str = stringSegment;
                  } else {
                    str += String.fromCharCode(0);
                    str += stringSegment;
                  }
                  decodeStartPtr = currentBytePtr + 1;
                }
              }
            } else {
              var a = new Array(length);
              for (var i = 0; i < length; ++i) {
                a[i] = String.fromCharCode(HEAPU8[value + 4 + i]);
              }
              str = a.join("");
            }
            _free(value);
            return str;
          }, "toWireType": function(destructors, value) {
            if (value instanceof ArrayBuffer) {
              value = new Uint8Array(value);
            }
            var getLength;
            var valueIsOfTypeString = typeof value == "string";
            if (!(valueIsOfTypeString || value instanceof Uint8Array || value instanceof Uint8ClampedArray || value instanceof Int8Array)) {
              throwBindingError("Cannot pass non-string to std::string");
            }
            if (stdStringIsUTF8 && valueIsOfTypeString) {
              getLength = () => lengthBytesUTF8(value);
            } else {
              getLength = () => value.length;
            }
            var length = getLength();
            var ptr = _malloc(4 + length + 1);
            HEAPU32[ptr >> 2] = length;
            if (stdStringIsUTF8 && valueIsOfTypeString) {
              stringToUTF8(value, ptr + 4, length + 1);
            } else {
              if (valueIsOfTypeString) {
                for (var i = 0; i < length; ++i) {
                  var charCode = value.charCodeAt(i);
                  if (charCode > 255) {
                    _free(ptr);
                    throwBindingError("String has UTF-16 code units that do not fit in 8 bits");
                  }
                  HEAPU8[ptr + 4 + i] = charCode;
                }
              } else {
                for (var i = 0; i < length; ++i) {
                  HEAPU8[ptr + 4 + i] = value[i];
                }
              }
            }
            if (destructors !== null) {
              destructors.push(_free, ptr);
            }
            return ptr;
          }, "argPackAdvance": 8, "readValueFromPointer": simpleReadValueFromPointer, destructorFunction: function(ptr) {
            _free(ptr);
          } });
        }
        function __embind_register_std_wstring(rawType, charSize, name) {
          name = readLatin1String(name);
          var decodeString, encodeString, getHeap, lengthBytesUTF, shift;
          if (charSize === 2) {
            decodeString = UTF16ToString;
            encodeString = stringToUTF16;
            lengthBytesUTF = lengthBytesUTF16;
            getHeap = () => HEAPU16;
            shift = 1;
          } else if (charSize === 4) {
            decodeString = UTF32ToString;
            encodeString = stringToUTF32;
            lengthBytesUTF = lengthBytesUTF32;
            getHeap = () => HEAPU32;
            shift = 2;
          }
          registerType(rawType, { name, "fromWireType": function(value) {
            var length = HEAPU32[value >> 2];
            var HEAP = getHeap();
            var str;
            var decodeStartPtr = value + 4;
            for (var i = 0; i <= length; ++i) {
              var currentBytePtr = value + 4 + i * charSize;
              if (i == length || HEAP[currentBytePtr >> shift] == 0) {
                var maxReadBytes = currentBytePtr - decodeStartPtr;
                var stringSegment = decodeString(decodeStartPtr, maxReadBytes);
                if (str === void 0) {
                  str = stringSegment;
                } else {
                  str += String.fromCharCode(0);
                  str += stringSegment;
                }
                decodeStartPtr = currentBytePtr + charSize;
              }
            }
            _free(value);
            return str;
          }, "toWireType": function(destructors, value) {
            if (!(typeof value == "string")) {
              throwBindingError("Cannot pass non-string to C++ string type " + name);
            }
            var length = lengthBytesUTF(value);
            var ptr = _malloc(4 + length + charSize);
            HEAPU32[ptr >> 2] = length >> shift;
            encodeString(value, ptr + 4, length + charSize);
            if (destructors !== null) {
              destructors.push(_free, ptr);
            }
            return ptr;
          }, "argPackAdvance": 8, "readValueFromPointer": simpleReadValueFromPointer, destructorFunction: function(ptr) {
            _free(ptr);
          } });
        }
        function __embind_register_value_object(rawType, name, constructorSignature, rawConstructor, destructorSignature, rawDestructor) {
          structRegistrations[rawType] = { name: readLatin1String(name), rawConstructor: embind__requireFunction(constructorSignature, rawConstructor), rawDestructor: embind__requireFunction(destructorSignature, rawDestructor), fields: [] };
        }
        function __embind_register_value_object_field(structType, fieldName, getterReturnType, getterSignature, getter, getterContext, setterArgumentType, setterSignature, setter, setterContext) {
          structRegistrations[structType].fields.push({ fieldName: readLatin1String(fieldName), getterReturnType, getter: embind__requireFunction(getterSignature, getter), getterContext, setterArgumentType, setter: embind__requireFunction(setterSignature, setter), setterContext });
        }
        function __embind_register_void(rawType, name) {
          name = readLatin1String(name);
          registerType(rawType, { isVoid: true, name, "argPackAdvance": 0, "fromWireType": function() {
            return void 0;
          }, "toWireType": function(destructors, o) {
            return void 0;
          } });
        }
        function __emscripten_date_now() {
          return Date.now();
        }
        function __localtime_js(time, tmPtr) {
          var date = new Date(HEAP32[time >> 2] * 1e3);
          HEAP32[tmPtr >> 2] = date.getSeconds();
          HEAP32[tmPtr + 4 >> 2] = date.getMinutes();
          HEAP32[tmPtr + 8 >> 2] = date.getHours();
          HEAP32[tmPtr + 12 >> 2] = date.getDate();
          HEAP32[tmPtr + 16 >> 2] = date.getMonth();
          HEAP32[tmPtr + 20 >> 2] = date.getFullYear() - 1900;
          HEAP32[tmPtr + 24 >> 2] = date.getDay();
          var start = new Date(date.getFullYear(), 0, 1);
          var yday = (date.getTime() - start.getTime()) / (1e3 * 60 * 60 * 24) | 0;
          HEAP32[tmPtr + 28 >> 2] = yday;
          HEAP32[tmPtr + 36 >> 2] = -(date.getTimezoneOffset() * 60);
          var summerOffset = new Date(date.getFullYear(), 6, 1).getTimezoneOffset();
          var winterOffset = start.getTimezoneOffset();
          var dst = (summerOffset != winterOffset && date.getTimezoneOffset() == Math.min(winterOffset, summerOffset)) | 0;
          HEAP32[tmPtr + 32 >> 2] = dst;
        }
        function __mktime_js(tmPtr) {
          var date = new Date(HEAP32[tmPtr + 20 >> 2] + 1900, HEAP32[tmPtr + 16 >> 2], HEAP32[tmPtr + 12 >> 2], HEAP32[tmPtr + 8 >> 2], HEAP32[tmPtr + 4 >> 2], HEAP32[tmPtr >> 2], 0);
          var dst = HEAP32[tmPtr + 32 >> 2];
          var guessedOffset = date.getTimezoneOffset();
          var start = new Date(date.getFullYear(), 0, 1);
          var summerOffset = new Date(date.getFullYear(), 6, 1).getTimezoneOffset();
          var winterOffset = start.getTimezoneOffset();
          var dstOffset = Math.min(winterOffset, summerOffset);
          if (dst < 0) {
            HEAP32[tmPtr + 32 >> 2] = Number(summerOffset != winterOffset && dstOffset == guessedOffset);
          } else if (dst > 0 != (dstOffset == guessedOffset)) {
            var nonDstOffset = Math.max(winterOffset, summerOffset);
            var trueOffset = dst > 0 ? dstOffset : nonDstOffset;
            date.setTime(date.getTime() + (trueOffset - guessedOffset) * 6e4);
          }
          HEAP32[tmPtr + 24 >> 2] = date.getDay();
          var yday = (date.getTime() - start.getTime()) / (1e3 * 60 * 60 * 24) | 0;
          HEAP32[tmPtr + 28 >> 2] = yday;
          HEAP32[tmPtr >> 2] = date.getSeconds();
          HEAP32[tmPtr + 4 >> 2] = date.getMinutes();
          HEAP32[tmPtr + 8 >> 2] = date.getHours();
          HEAP32[tmPtr + 12 >> 2] = date.getDate();
          HEAP32[tmPtr + 16 >> 2] = date.getMonth();
          return date.getTime() / 1e3 | 0;
        }
        function _tzset_impl(timezone, daylight, tzname) {
          var currentYear = (/* @__PURE__ */ new Date()).getFullYear();
          var winter = new Date(currentYear, 0, 1);
          var summer = new Date(currentYear, 6, 1);
          var winterOffset = winter.getTimezoneOffset();
          var summerOffset = summer.getTimezoneOffset();
          var stdTimezoneOffset = Math.max(winterOffset, summerOffset);
          HEAP32[timezone >> 2] = stdTimezoneOffset * 60;
          HEAP32[daylight >> 2] = Number(winterOffset != summerOffset);
          function extractZone(date) {
            var match = date.toTimeString().match(/\(([A-Za-z ]+)\)$/);
            return match ? match[1] : "GMT";
          }
          var winterName = extractZone(winter);
          var summerName = extractZone(summer);
          var winterNamePtr = allocateUTF8(winterName);
          var summerNamePtr = allocateUTF8(summerName);
          if (summerOffset < winterOffset) {
            HEAPU32[tzname >> 2] = winterNamePtr;
            HEAPU32[tzname + 4 >> 2] = summerNamePtr;
          } else {
            HEAPU32[tzname >> 2] = summerNamePtr;
            HEAPU32[tzname + 4 >> 2] = winterNamePtr;
          }
        }
        function __tzset_js(timezone, daylight, tzname) {
          if (__tzset_js.called) return;
          __tzset_js.called = true;
          _tzset_impl(timezone, daylight, tzname);
        }
        function _abort() {
          abort("");
        }
        function _emscripten_memcpy_big(dest, src, num) {
          HEAPU8.copyWithin(dest, src, src + num);
        }
        function getHeapMax() {
          return 2147483648;
        }
        function emscripten_realloc_buffer(size) {
          try {
            wasmMemory.grow(size - buffer.byteLength + 65535 >>> 16);
            updateGlobalBufferAndViews(wasmMemory.buffer);
            return 1;
          } catch (e) {
          }
        }
        function _emscripten_resize_heap(requestedSize) {
          var oldSize = HEAPU8.length;
          requestedSize = requestedSize >>> 0;
          var maxHeapSize = getHeapMax();
          if (requestedSize > maxHeapSize) {
            return false;
          }
          let alignUp = (x, multiple) => x + (multiple - x % multiple) % multiple;
          for (var cutDown = 1; cutDown <= 4; cutDown *= 2) {
            var overGrownHeapSize = oldSize * (1 + 0.2 / cutDown);
            overGrownHeapSize = Math.min(overGrownHeapSize, requestedSize + 100663296);
            var newSize = Math.min(maxHeapSize, alignUp(Math.max(requestedSize, overGrownHeapSize), 65536));
            var replacement = emscripten_realloc_buffer(newSize);
            if (replacement) {
              return true;
            }
          }
          return false;
        }
        var ENV = {};
        function getExecutableName() {
          return thisProgram || "./this.program";
        }
        function getEnvStrings() {
          if (!getEnvStrings.strings) {
            var lang = (typeof navigator == "object" && navigator.languages && navigator.languages[0] || "C").replace("-", "_") + ".UTF-8";
            var env = { "USER": "web_user", "LOGNAME": "web_user", "PATH": "/", "PWD": "/", "HOME": "/home/web_user", "LANG": lang, "_": getExecutableName() };
            for (var x in ENV) {
              if (ENV[x] === void 0) delete env[x];
              else env[x] = ENV[x];
            }
            var strings = [];
            for (var x in env) {
              strings.push(x + "=" + env[x]);
            }
            getEnvStrings.strings = strings;
          }
          return getEnvStrings.strings;
        }
        function _environ_get(__environ, environ_buf) {
          var bufSize = 0;
          getEnvStrings().forEach(function(string, i) {
            var ptr = environ_buf + bufSize;
            HEAPU32[__environ + i * 4 >> 2] = ptr;
            writeAsciiToMemory(string, ptr);
            bufSize += string.length + 1;
          });
          return 0;
        }
        function _environ_sizes_get(penviron_count, penviron_buf_size) {
          var strings = getEnvStrings();
          HEAPU32[penviron_count >> 2] = strings.length;
          var bufSize = 0;
          strings.forEach(function(string) {
            bufSize += string.length + 1;
          });
          HEAPU32[penviron_buf_size >> 2] = bufSize;
          return 0;
        }
        function _getTempRet0() {
          return getTempRet0();
        }
        function _jsClose(handleLo, handleHi) {
          return Module2.extractor.close((handleLo >>> 0) + handleHi * 4294967296);
        }
        function _jsCreate(filename) {
          const handle = Module2.extractor.create(UTF32ToString(filename));
          Module2.setTempRet0(handle / 4294967296 | 0);
          return handle % 4294967296;
        }
        function _jsOpen(filename) {
          const handle = Module2.extractor.open(UTF32ToString(filename));
          Module2.setTempRet0(handle / 4294967296 | 0);
          return handle % 4294967296;
        }
        function _jsRead(handleLo, handleHi, buf, size) {
          return Module2.extractor.read((handleLo >>> 0) + handleHi * 4294967296, buf, size);
        }
        function _jsSeek(handleLo, handleHi, offsetLo, offsetHi, method) {
          return Module2.extractor.seek((handleLo >>> 0) + handleHi * 4294967296, (offsetLo >>> 0) + offsetHi * 4294967296, UTF8ToString(method));
        }
        function _jsTell(handleLo, handleHi) {
          const pos = Module2.extractor.tell((handleLo >>> 0) + handleHi * 4294967296);
          Module2.setTempRet0(pos / 4294967296 | 0);
          return pos % 4294967296;
        }
        function _jsWrite(handleLo, handleHi, buf, size) {
          return Module2.extractor.write((handleLo >>> 0) + handleHi * 4294967296, buf, size);
        }
        function _llvm_eh_typeid_for(type) {
          return type;
        }
        function _setTempRet0(val) {
          setTempRet0(val);
        }
        InternalError = Module2["InternalError"] = extendError(Error, "InternalError");
        embind_init_charCodes();
        BindingError = Module2["BindingError"] = extendError(Error, "BindingError");
        init_ClassHandle();
        init_embind();
        init_RegisteredPointer();
        UnboundTypeError = Module2["UnboundTypeError"] = extendError(Error, "UnboundTypeError");
        init_emval();
        var asmLibraryArg = { "p": ___cxa_allocate_exception, "r": ___cxa_begin_catch, "t": ___cxa_end_catch, "c": ___cxa_find_matching_catch_2, "d": ___cxa_find_matching_catch_3, "l": ___cxa_find_matching_catch_4, "ea": ___cxa_free_exception, "o": ___cxa_throw, "e": ___resumeException, "V": ___syscall_fchownat, "U": ___syscall_symlink, "fa": __embind_finalize_value_object, "F": __embind_register_bigint, "ca": __embind_register_bool, "ia": __embind_register_class, "ha": __embind_register_class_constructor, "w": __embind_register_class_function, "ba": __embind_register_emval, "z": __embind_register_float, "q": __embind_register_integer, "j": __embind_register_memory_view, "y": __embind_register_std_string, "u": __embind_register_std_wstring, "v": __embind_register_value_object, "ga": __embind_register_value_object_field, "da": __embind_register_void, "Y": __emscripten_date_now, "Z": __localtime_js, "_": __mktime_js, "$": __tzset_js, "x": _abort, "aa": _emscripten_memcpy_big, "T": _emscripten_resize_heap, "W": _environ_get, "X": _environ_sizes_get, "a": _getTempRet0, "b": invoke_ii, "h": invoke_iii, "g": invoke_iiii, "n": invoke_iiiii, "E": invoke_iiiiiii, "D": invoke_iiiiiiiiii, "O": invoke_iiiiiijii, "Q": invoke_ji, "A": invoke_v, "m": invoke_vi, "f": invoke_vii, "i": invoke_viii, "C": invoke_viiii, "ja": invoke_viiiii, "B": invoke_viiiiiiiii, "k": invoke_viiiiiiiiii, "P": invoke_vij, "R": invoke_viji, "M": invoke_vj, "N": _jsClose, "K": _jsCreate, "L": _jsOpen, "I": _jsRead, "H": _jsSeek, "G": _jsTell, "J": _jsWrite, "s": _llvm_eh_typeid_for, "S": _setTempRet0 };
        var asm = createWasm();
        var ___wasm_call_ctors = Module2["___wasm_call_ctors"] = function() {
          return (___wasm_call_ctors = Module2["___wasm_call_ctors"] = Module2["asm"]["la"]).apply(null, arguments);
        };
        var _free = Module2["_free"] = function() {
          return (_free = Module2["_free"] = Module2["asm"]["ma"]).apply(null, arguments);
        };
        var _malloc = Module2["_malloc"] = function() {
          return (_malloc = Module2["_malloc"] = Module2["asm"]["na"]).apply(null, arguments);
        };
        var ___getTypeName = Module2["___getTypeName"] = function() {
          return (___getTypeName = Module2["___getTypeName"] = Module2["asm"]["pa"]).apply(null, arguments);
        };
        var ___embind_register_native_and_builtin_types = Module2["___embind_register_native_and_builtin_types"] = function() {
          return (___embind_register_native_and_builtin_types = Module2["___embind_register_native_and_builtin_types"] = Module2["asm"]["qa"]).apply(null, arguments);
        };
        var _setThrew = Module2["_setThrew"] = function() {
          return (_setThrew = Module2["_setThrew"] = Module2["asm"]["ra"]).apply(null, arguments);
        };
        var stackSave = Module2["stackSave"] = function() {
          return (stackSave = Module2["stackSave"] = Module2["asm"]["sa"]).apply(null, arguments);
        };
        var stackRestore = Module2["stackRestore"] = function() {
          return (stackRestore = Module2["stackRestore"] = Module2["asm"]["ta"]).apply(null, arguments);
        };
        var ___cxa_can_catch = Module2["___cxa_can_catch"] = function() {
          return (___cxa_can_catch = Module2["___cxa_can_catch"] = Module2["asm"]["ua"]).apply(null, arguments);
        };
        var ___cxa_is_pointer_type = Module2["___cxa_is_pointer_type"] = function() {
          return (___cxa_is_pointer_type = Module2["___cxa_is_pointer_type"] = Module2["asm"]["va"]).apply(null, arguments);
        };
        var dynCall_viji = Module2["dynCall_viji"] = function() {
          return (dynCall_viji = Module2["dynCall_viji"] = Module2["asm"]["wa"]).apply(null, arguments);
        };
        var dynCall_ji = Module2["dynCall_ji"] = function() {
          return (dynCall_ji = Module2["dynCall_ji"] = Module2["asm"]["xa"]).apply(null, arguments);
        };
        var dynCall_vij = Module2["dynCall_vij"] = function() {
          return (dynCall_vij = Module2["dynCall_vij"] = Module2["asm"]["ya"]).apply(null, arguments);
        };
        var dynCall_iiiiiijii = Module2["dynCall_iiiiiijii"] = function() {
          return (dynCall_iiiiiijii = Module2["dynCall_iiiiiijii"] = Module2["asm"]["za"]).apply(null, arguments);
        };
        var dynCall_vj = Module2["dynCall_vj"] = function() {
          return (dynCall_vj = Module2["dynCall_vj"] = Module2["asm"]["Aa"]).apply(null, arguments);
        };
        function invoke_vi(index, a1) {
          var sp = stackSave();
          try {
            getWasmTableEntry(index)(a1);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_ii(index, a1) {
          var sp = stackSave();
          try {
            return getWasmTableEntry(index)(a1);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_iii(index, a1, a2) {
          var sp = stackSave();
          try {
            return getWasmTableEntry(index)(a1, a2);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_vii(index, a1, a2) {
          var sp = stackSave();
          try {
            getWasmTableEntry(index)(a1, a2);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_viii(index, a1, a2, a3) {
          var sp = stackSave();
          try {
            getWasmTableEntry(index)(a1, a2, a3);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_iiiii(index, a1, a2, a3, a4) {
          var sp = stackSave();
          try {
            return getWasmTableEntry(index)(a1, a2, a3, a4);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_iiii(index, a1, a2, a3) {
          var sp = stackSave();
          try {
            return getWasmTableEntry(index)(a1, a2, a3);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_iiiiiii(index, a1, a2, a3, a4, a5, a6) {
          var sp = stackSave();
          try {
            return getWasmTableEntry(index)(a1, a2, a3, a4, a5, a6);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_iiiiiiiiii(index, a1, a2, a3, a4, a5, a6, a7, a8, a9) {
          var sp = stackSave();
          try {
            return getWasmTableEntry(index)(a1, a2, a3, a4, a5, a6, a7, a8, a9);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_viiii(index, a1, a2, a3, a4) {
          var sp = stackSave();
          try {
            getWasmTableEntry(index)(a1, a2, a3, a4);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_viiiiiiiii(index, a1, a2, a3, a4, a5, a6, a7, a8, a9) {
          var sp = stackSave();
          try {
            getWasmTableEntry(index)(a1, a2, a3, a4, a5, a6, a7, a8, a9);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_v(index) {
          var sp = stackSave();
          try {
            getWasmTableEntry(index)();
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_viiiii(index, a1, a2, a3, a4, a5) {
          var sp = stackSave();
          try {
            getWasmTableEntry(index)(a1, a2, a3, a4, a5);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_viiiiiiiiii(index, a1, a2, a3, a4, a5, a6, a7, a8, a9, a10) {
          var sp = stackSave();
          try {
            getWasmTableEntry(index)(a1, a2, a3, a4, a5, a6, a7, a8, a9, a10);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_viji(index, a1, a2, a3, a4) {
          var sp = stackSave();
          try {
            dynCall_viji(index, a1, a2, a3, a4);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_ji(index, a1) {
          var sp = stackSave();
          try {
            return dynCall_ji(index, a1);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_vij(index, a1, a2, a3) {
          var sp = stackSave();
          try {
            dynCall_vij(index, a1, a2, a3);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_iiiiiijii(index, a1, a2, a3, a4, a5, a6, a7, a8, a9) {
          var sp = stackSave();
          try {
            return dynCall_iiiiiijii(index, a1, a2, a3, a4, a5, a6, a7, a8, a9);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        function invoke_vj(index, a1, a2) {
          var sp = stackSave();
          try {
            dynCall_vj(index, a1, a2);
          } catch (e) {
            stackRestore(sp);
            if (e !== e + 0) throw e;
            _setThrew(1, 0);
          }
        }
        Module2["setTempRet0"] = setTempRet0;
        var calledRun;
        function ExitStatus(status) {
          this.name = "ExitStatus";
          this.message = "Program terminated with exit(" + status + ")";
          this.status = status;
        }
        dependenciesFulfilled = function runCaller() {
          if (!calledRun) run();
          if (!calledRun) dependenciesFulfilled = runCaller;
        };
        function run(args) {
          args = args || arguments_;
          if (runDependencies > 0) {
            return;
          }
          preRun();
          if (runDependencies > 0) {
            return;
          }
          function doRun() {
            if (calledRun) return;
            calledRun = true;
            Module2["calledRun"] = true;
            if (ABORT) return;
            initRuntime();
            readyPromiseResolve(Module2);
            if (Module2["onRuntimeInitialized"]) Module2["onRuntimeInitialized"]();
            postRun();
          }
          if (Module2["setStatus"]) {
            Module2["setStatus"]("Running...");
            setTimeout(function() {
              setTimeout(function() {
                Module2["setStatus"]("");
              }, 1);
              doRun();
            }, 1);
          } else {
            doRun();
          }
        }
        Module2["run"] = run;
        if (Module2["preInit"]) {
          if (typeof Module2["preInit"] == "function") Module2["preInit"] = [Module2["preInit"]];
          while (Module2["preInit"].length > 0) {
            Module2["preInit"].pop()();
          }
        }
        run();
        return Module2.ready;
      });
    })();
    if (typeof exports === "object" && typeof module === "object")
      module.exports = Module;
    else if (typeof define === "function" && define["amd"])
      define([], function() {
        return Module;
      });
    else if (typeof exports === "object")
      exports["Module"] = Module;
  }
});

// node_modules/node-unrar-js/dist/js/unrar.singleton.js
var require_unrar_singleton = __commonJS({
  "node_modules/node-unrar-js/dist/js/unrar.singleton.js"(exports) {
    "use strict";
    var __importDefault = exports && exports.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.getUnrar = void 0;
    var unrar_1 = __importDefault(require_unrar());
    var unrar;
    async function getUnrar(options) {
      if (!unrar) {
        unrar = await (0, unrar_1.default)(options);
      }
      return unrar;
    }
    exports.getUnrar = getUnrar;
  }
});

// node_modules/node-unrar-js/dist/js/ExtractorData.helper.js
var require_ExtractorData_helper = __commonJS({
  "node_modules/node-unrar-js/dist/js/ExtractorData.helper.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.DataFile = void 0;
    var DataFile = class {
      constructor(data) {
        this.buffers = [];
        this.pos = 0;
        this.size = 0;
        if (data) {
          this.buffers.push(data);
          this.size = data.byteLength;
          this.pos = 0;
        }
      }
      read(size) {
        this.flatten();
        if (size + this.pos > this.size) {
          return null;
        }
        const oldPos = this.pos;
        this.pos += size;
        return this.buffers[0].slice(oldPos, this.pos);
      }
      readAll() {
        this.flatten();
        return this.buffers[0] || new Uint8Array();
      }
      write(data) {
        this.buffers.push(data);
        this.size += data.byteLength;
        this.pos += data.byteLength;
        return true;
      }
      tell() {
        return this.pos;
      }
      seek(pos, method) {
        let newPos = this.pos;
        if (method === "SET") {
          newPos = pos;
        } else if (method === "CUR") {
          newPos += pos;
        } else {
          newPos = this.size - pos;
        }
        if (newPos < 0 || newPos > this.size) {
          return false;
        }
        this.pos = newPos;
        return true;
      }
      flatten() {
        if (this.buffers.length <= 1) {
          return;
        }
        const newBuffer = new Uint8Array(this.size);
        let offset = 0;
        for (const buffer of this.buffers) {
          newBuffer.set(buffer, offset);
          offset += buffer.byteLength;
        }
        this.buffers = [newBuffer];
      }
    };
    exports.DataFile = DataFile;
  }
});

// node_modules/node-unrar-js/dist/js/ExtractorData.js
var require_ExtractorData = __commonJS({
  "node_modules/node-unrar-js/dist/js/ExtractorData.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.ExtractorData = void 0;
    var ExtractorData_helper_1 = require_ExtractorData_helper();
    var Extractor_1 = require_Extractor();
    var ExtractorData = class extends Extractor_1.Extractor {
      // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types,@typescript-eslint/no-explicit-any
      constructor(unrar, data, password) {
        super(unrar, password);
        this.dataFiles = {};
        this.dataFileMap = {};
        this.currentFd = 1;
        const rarFile = {
          file: new ExtractorData_helper_1.DataFile(new Uint8Array(data)),
          fd: this.currentFd++
        };
        this._filePath = "_defaultUnrarJS_.rar";
        this.dataFiles[this._filePath] = rarFile;
        this.dataFileMap[rarFile.fd] = this._filePath;
      }
      extract(options = {}) {
        const { arcHeader, files } = super.extract(options);
        function* getFiles() {
          for (const file of files) {
            if (!file.fileHeader.flags.directory) {
              file.extraction = this.dataFiles[this.getExtractedFileName(file.fileHeader.name)].file.readAll();
            }
            yield file;
          }
        }
        return { arcHeader, files: getFiles.call(this) };
      }
      getExtractedFileName(filename) {
        return `*Extracted*/${filename}`;
      }
      open(filename) {
        const dataFile = this.dataFiles[filename];
        if (!dataFile) {
          return 0;
        }
        return dataFile.fd;
      }
      create(filename) {
        const fd = this.currentFd++;
        this.dataFiles[this.getExtractedFileName(filename)] = {
          file: new ExtractorData_helper_1.DataFile(),
          fd: this.currentFd++
        };
        this.dataFileMap[fd] = this.getExtractedFileName(filename);
        return fd;
      }
      closeFile(fd) {
        const fileData = this.dataFiles[this.dataFileMap[fd]];
        if (!fileData) {
          return;
        }
        fileData.file.seek(0, "SET");
      }
      read(fd, buf, size) {
        const fileData = this.dataFiles[this.dataFileMap[fd]];
        if (!fileData) {
          return -1;
        }
        const data = fileData.file.read(size);
        if (data === null) {
          return -1;
        }
        this.unrar.HEAPU8.set(data, buf);
        return data.byteLength;
      }
      write(fd, buf, size) {
        const fileData = this.dataFiles[this.dataFileMap[fd]];
        if (!fileData) {
          return false;
        }
        fileData.file.write(this.unrar.HEAPU8.slice(buf, buf + size));
        return true;
      }
      tell(fd) {
        const fileData = this.dataFiles[this.dataFileMap[fd]];
        if (!fileData) {
          return -1;
        }
        return fileData.file.tell();
      }
      seek(fd, pos, method) {
        const fileData = this.dataFiles[this.dataFileMap[fd]];
        if (!fileData) {
          return false;
        }
        return fileData.file.seek(pos, method);
      }
    };
    exports.ExtractorData = ExtractorData;
  }
});

// node_modules/node-unrar-js/dist/index.esm.js
var require_index_esm = __commonJS({
  "node_modules/node-unrar-js/dist/index.esm.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __exportStar = exports && exports.__exportStar || function(m, exports2) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p)) __createBinding(exports2, m, p);
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createExtractorFromData = void 0;
    var ExtractorData_1 = require_ExtractorData();
    var unrar_singleton_1 = require_unrar_singleton();
    __exportStar(require_Extractor(), exports);
    async function createExtractorFromData({ wasmBinary, data, password = "" }) {
      const unrar = await (0, unrar_singleton_1.getUnrar)(wasmBinary && { wasmBinary });
      const extractor = new ExtractorData_1.ExtractorData(unrar, data, password);
      unrar.extractor = extractor;
      return extractor;
    }
    exports.createExtractorFromData = createExtractorFromData;
  }
});

// node_modules/node-unrar-js/dist/index.js
var require_dist = __commonJS({
  "node_modules/node-unrar-js/dist/index.js"(exports) {
    "use strict";
    var __createBinding = exports && exports.__createBinding || (Object.create ? (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    }) : (function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    }));
    var __exportStar = exports && exports.__exportStar || function(m, exports2) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports2, p)) __createBinding(exports2, m, p);
    };
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.createExtractorFromFile = void 0;
    var ExtractorFile_1 = require_ExtractorFile();
    var unrar_singleton_1 = require_unrar_singleton();
    __exportStar(require_index_esm(), exports);
    async function createExtractorFromFile2({ wasmBinary, filepath, targetPath = "", password = "", filenameTransform = (filename) => filename }) {
      const unrar = await (0, unrar_singleton_1.getUnrar)(wasmBinary && { wasmBinary });
      const extractor = new ExtractorFile_1.ExtractorFile(unrar, filepath, targetPath, password, filenameTransform);
      unrar.extractor = extractor;
      return extractor;
    }
    exports.createExtractorFromFile = createExtractorFromFile2;
  }
});

// src/service/server.ts
import { randomBytes as randomBytes5, timingSafeEqual } from "node:crypto";
import http from "node:http";
import os4 from "node:os";
import path10 from "node:path";

// node_modules/@openchamber/sdk/dist/scrollbar-style.js
var GUEST_SCROLLING_ATTRIBUTE = "data-oc-scrolling";
var GUEST_SCROLLBAR_CSS = `
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [${GUEST_SCROLLING_ATTRIBUTE}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${GUEST_SCROLLING_ATTRIBUTE}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;
function installGuestScrollbarActivity(doc) {
  const root = doc.documentElement;
  if (root.hasAttribute("data-oc-scrollbar-activity"))
    return;
  root.setAttribute("data-oc-scrollbar-activity", "");
  const timers = /* @__PURE__ */ new WeakMap();
  doc.addEventListener("scroll", (event) => {
    const target = event.target === doc ? root : event.target;
    if (!(target instanceof Element))
      return;
    if (!target.hasAttribute("data-oc-scrolling"))
      target.setAttribute("data-oc-scrolling", "");
    const pending = timers.get(target);
    if (pending !== void 0)
      clearTimeout(pending);
    timers.set(target, setTimeout(() => {
      timers.delete(target);
      target.removeAttribute("data-oc-scrolling");
    }, 1e3));
  }, { capture: true, passive: true });
}
var GUEST_SCROLLBAR_SCRIPT = `(${installGuestScrollbarActivity.toString()})(document);`;

// node_modules/@openchamber/sdk/dist/manifest.js
var GUEST_PROVIDER_LOGO_BYTES_MAX = 1024 * 1024;
var TRACKER_URL_TOKENS = ["{id}", "{segment}", "{segments+}"];
var TRACKER_URL_TOKEN_SET = new Set(TRACKER_URL_TOKENS);

// node_modules/@openchamber/sdk/dist/session-events.js
var GUEST_SESSION_EVENT_TYPES = [
  "turn-finished",
  "turn-failed",
  "permission-asked",
  "question-asked",
  "turn-started",
  "session-created",
  "session-archived",
  "session-deleted"
];
var SESSION_EVENTS_IDLE_MS = 10 * 6e4;
var EVENT_TYPES = new Set(GUEST_SESSION_EVENT_TYPES);

// node_modules/@openchamber/sdk/dist/service-host.js
var SERVICE_HOST_PATH = "/service/call";
var OPENCHAMBER_HOST_CALLBACK_URL_ENV = "OPENCHAMBER_HOST_CALLBACK_URL";
var SERVICE_HOST_TIMEOUT_MS = 3e4;
var SERVICE_SCHEDULE_IDLE_MS = 10 * 6e4;
var MENTIONS_IDLE_MS = 10 * 6e4;
var ServiceHostError = class extends Error {
  code;
  status;
  constructor(message, code, status) {
    super(message);
    this.name = "ServiceHostError";
    this.code = code;
    this.status = status;
  }
};
var createServiceHost = ({ env }) => {
  const call = async (method, input) => {
    const base = env[OPENCHAMBER_HOST_CALLBACK_URL_ENV];
    const token2 = env.OPENCHAMBER_SERVICE_TOKEN;
    if (!base || !token2)
      throw new ServiceHostError("This service was not started by OpenChamber.", "HOST_UNAVAILABLE", 0);
    let response;
    try {
      response = await fetch(`${base.replace(/\/+$/, "")}${SERVICE_HOST_PATH}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token2}`, "Content-Type": "application/json" },
        body: JSON.stringify({ method, input }),
        signal: AbortSignal.timeout(SERVICE_HOST_TIMEOUT_MS)
      });
    } catch {
      throw new ServiceHostError("OpenChamber did not answer.", "HOST_UNAVAILABLE", 0);
    }
    const body = await response.json().catch(() => null);
    if (response.ok && body?.result !== void 0)
      return body.result;
    throw new ServiceHostError(body?.error?.message ?? `OpenChamber answered HTTP ${response.status}.`, body?.error?.code ?? "HOST_UNAVAILABLE", response.status);
  };
  return {
    sessions: {
      start: (input) => call("sessions.start", input),
      send: (sessionId, prompt) => call("sessions.send", { sessionId, prompt }),
      retry: (sessionId) => call("sessions.retry", { sessionId }),
      status: (sessionId) => call("sessions.status", { sessionId }),
      lastReply: (sessionId) => call("sessions.lastReply", { sessionId }),
      stop: (sessionId) => call("sessions.stop", { sessionId }),
      answerPermission: (sessionId, requestId, answer) => call("sessions.answerPermission", { sessionId, requestId, ...answer }),
      answerForm: (sessionId, formId, values, message) => call("sessions.answerForm", { sessionId, formId, values, ...message === void 0 ? {} : { message } })
    },
    setInstructions: (directory, text) => call("instructions.set", { directory, text }),
    emit: (topic, data) => call("panels.emit", { topic, data }),
    readSettings: () => call("settings.read", {}).then(({ settings }) => settings),
    readLocale: () => call("locale.read", {}).then(({ locale }) => locale),
    opencodePlugin: {
      getOptions: () => call("opencodePlugin.getOptions", {}),
      setOptions: (options, update) => {
        const input = { options };
        if (update?.unset !== void 0)
          input.unset = update.unset;
        if (update?.replace !== void 0)
          input.replace = update.replace;
        return call("opencodePlugin.setOptions", input);
      }
    },
    needsConfiguration: (message) => call("status.set", { needsConfiguration: message }),
    setMark: (target, mark) => call("marks.set", { target, mark }),
    notify: (input) => call("notifications.send", input),
    providerAccounts: {
      list: () => call("providerAccounts.list", {}).then(({ providers }) => providers),
      activate: (input) => call("providerAccounts.activate", input)
    }
  };
};

// node_modules/@openchamber/sdk/dist/contract.js
var GUEST_FILE_STAT_KINDS = ["file", "directory", "other", "missing"];
var GUEST_GENERATE_LATE_KEEP_MS = 60 * 6e4;
var HOST_REQUEST_ERROR_CODES = [
  "HOST_UNAVAILABLE",
  "HOST_TIMEOUT",
  "HOST_REJECTED",
  "DISCONNECTED",
  "DISABLED",
  "BAD_PATH",
  "NO_INTEGRATION",
  "NO_SERVICE",
  "SERVICE_FAILED",
  "REQUEST_FAILED",
  "RESPONSE_TOO_LARGE",
  "NO_SESSION",
  "SESSION_BUSY",
  "NOT_GRANTED",
  "NO_DIRECTORY",
  "NOT_FOUND",
  "FILE_TOO_LARGE",
  "DENIED",
  "NO_MODEL",
  "MODEL_FAILED",
  "TOO_MANY_NOTIFICATIONS",
  "UNSUPPORTED"
];
var SERVICE_STATUS_VALUES = ["stopped", "starting", "ready", "failed"];
var hostRequestErrorCodeSet = new Set(HOST_REQUEST_ERROR_CODES);
var serviceStatusSet = new Set(SERVICE_STATUS_VALUES);
var fileStatKindSet = new Set(GUEST_FILE_STAT_KINDS);

// node_modules/@openchamber/sdk/dist/service-providers.js
var BROWSER_CONTROL_ACTIONS = [
  "browser.open",
  "browser.snapshot",
  "browser.click",
  "browser.type",
  "browser.select",
  "browser.scroll",
  "browser.back",
  "browser.forward",
  "browser.inspect",
  "browser.capture",
  "browser.resize",
  "browser.close"
];
var BROWSER_PROVIDER_IDLE_MS = 10 * 6e4;
var CONTROL_ACTIONS = new Set(BROWSER_CONTROL_ACTIONS);
var SOURCE_CONTROL_PROVIDER_IDLE_MS = 10 * 6e4;
var NOTIFICATIONS_PROVIDER_IDLE_MS = 10 * 6e4;
var TRACKER_PROVIDER_IDLE_MS = 10 * 6e4;
var QUOTA_PROVIDER_IDLE_MS = 10 * 6e4;

// node_modules/@openchamber/sdk/dist/service-surface.js
var SURFACE_CONTROLLERS = ["none", "agent", "user"];
var CONTROLLERS = new Set(SURFACE_CONTROLLERS);

// src/core/adapter.ts
import { access as access4, lstat, readdir, readFile as readFile4, realpath as realpath2, stat as stat5 } from "node:fs/promises";
import { constants as fsConstants3 } from "node:fs";
import os2 from "node:os";
import path6 from "node:path";

// src/shared/mime.ts
var IMAGE_EXTENSIONS = /* @__PURE__ */ new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".avif",
  ".bmp"
]);
var ARCHIVE_EXTENSIONS = /* @__PURE__ */ new Set([".cbz", ".zip", ".cbr", ".rar"]);
var PDF_EXTENSIONS = /* @__PURE__ */ new Set([".pdf"]);
var UNSUPPORTED_BOOK_EXTENSIONS = /* @__PURE__ */ new Set([".cb7", ".7z", ".epub", ".mobi", ".azw3", ".djvu"]);
var IGNORED_BASENAMES = /* @__PURE__ */ new Set([".ds_store", "thumbs.db", "desktop.ini", "@eadir", "__macosx"]);
var collator = new Intl.Collator(void 0, { numeric: true, sensitivity: "base" });
function compareNatural(a, b) {
  return collator.compare(a, b);
}
function extLower(filename) {
  const normalized = filename.replace(/\\/g, "/");
  const slash = normalized.lastIndexOf("/");
  const base = slash >= 0 ? normalized.slice(slash + 1) : normalized;
  const dot = base.lastIndexOf(".");
  if (dot <= 0) return "";
  return base.slice(dot).toLowerCase();
}
function isIgnoredEntryName(entryPath) {
  const normalized = entryPath.replace(/\\/g, "/");
  const segments = normalized.split("/").filter(Boolean);
  if (segments.length === 0) return true;
  for (const segment of segments) {
    const lower = segment.toLowerCase();
    if (segment.startsWith(".") || IGNORED_BASENAMES.has(lower)) {
      return true;
    }
  }
  return false;
}
function isImageFilename(filename) {
  if (isIgnoredEntryName(filename)) return false;
  return IMAGE_EXTENSIONS.has(extLower(filename));
}
function mimeFromExtension(filename) {
  switch (extLower(filename)) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".avif":
      return "image/avif";
    case ".bmp":
      return "image/bmp";
    default:
      return "application/octet-stream";
  }
}
function detectImageMime(bytes) {
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) {
    return "image/jpeg";
  }
  if (bytes.length >= 8 && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10) {
    return "image/png";
  }
  if (bytes.length >= 12 && bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70 && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80) {
    return "image/webp";
  }
  if (bytes.length >= 6 && bytes[0] === 71 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 56 && (bytes[4] === 55 || bytes[4] === 57) && bytes[5] === 97) {
    return "image/gif";
  }
  if (bytes.length >= 2 && bytes[0] === 66 && bytes[1] === 77) {
    return "image/bmp";
  }
  if (bytes.length >= 12 && bytes[4] === 102 && bytes[5] === 116 && bytes[6] === 121 && bytes[7] === 112) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return "image/avif";
    }
  }
  return null;
}
function isAnimatedGif(bytes) {
  if (detectImageMime(bytes) !== "image/gif") return false;
  let frames = 0;
  let i = 10;
  if (i >= bytes.length) return false;
  const packed = bytes[10];
  i = 13;
  if ((packed & 128) !== 0) {
    i += 3 * (1 << (packed & 7) + 1);
  }
  while (i < bytes.length) {
    const block = bytes[i++];
    if (block === 44) {
      frames += 1;
      if (frames >= 2) return true;
      if (i + 9 > bytes.length) break;
      const imgPacked = bytes[i + 8];
      i += 9;
      if ((imgPacked & 128) !== 0) {
        i += 3 * (1 << (imgPacked & 7) + 1);
      }
      i += 1;
      while (i < bytes.length) {
        const subLen = bytes[i++];
        if (subLen === 0) break;
        i += subLen;
      }
    } else if (block === 33) {
      i += 1;
      while (i < bytes.length) {
        const subLen = bytes[i++];
        if (subLen === 0) break;
        i += subLen;
      }
    } else if (block === 59) {
      break;
    } else {
      break;
    }
  }
  return false;
}

// src/core/cbr-reader.ts
var import_node_unrar_js = __toESM(require_dist(), 1);
import { access as access3, readFile, stat as stat2, writeFile } from "node:fs/promises";
import path3 from "node:path";
import { fileURLToPath } from "node:url";

// src/core/errors.ts
var MangaError = class extends Error {
  code;
  status;
  constructor(code, status, message) {
    super(message);
    this.name = "MangaError";
    this.code = code;
    this.status = status;
  }
};
function isMangaError(value) {
  return value instanceof MangaError;
}

// src/core/image-probe.ts
import { open } from "node:fs/promises";
function readUint16BE(buf, offset) {
  return buf[offset] << 8 | buf[offset + 1];
}
function readUint16LE(buf, offset) {
  return buf[offset] | buf[offset + 1] << 8;
}
function readUint32BE(buf, offset) {
  return (buf[offset] << 24 >>> 0) + (buf[offset + 1] << 16 >>> 0) + (buf[offset + 2] << 8 >>> 0) + buf[offset + 3];
}
function readUint32LE(buf, offset) {
  return buf[offset] + (buf[offset + 1] << 8) + (buf[offset + 2] << 16) + (buf[offset + 3] << 24 >>> 0);
}
function readInt32LE(buf, offset) {
  return buf[offset] | buf[offset + 1] << 8 | buf[offset + 2] << 16 | buf[offset + 3] << 24;
}
function probePng(buf) {
  if (buf.length < 24) return null;
  if (buf[12] !== 73 || buf[13] !== 72 || buf[14] !== 68 || buf[15] !== 82) {
    return null;
  }
  const width = readUint32BE(buf, 16);
  const height = readUint32BE(buf, 20);
  if (width <= 0 || height <= 0) return null;
  return { width, height, mime: "image/png" };
}
function probeGif(buf) {
  if (buf.length < 10) return null;
  const width = readUint16LE(buf, 6);
  const height = readUint16LE(buf, 8);
  if (width <= 0 || height <= 0) return null;
  return { width, height, mime: "image/gif" };
}
function probeBmp(buf) {
  if (buf.length < 26) return null;
  const dibSize = readUint32LE(buf, 14);
  if (dibSize < 12) return null;
  if (dibSize === 12) {
    const width2 = readUint16LE(buf, 18);
    const height2 = readUint16LE(buf, 20);
    if (width2 <= 0 || height2 <= 0) return null;
    return { width: width2, height: height2, mime: "image/bmp" };
  }
  const width = Math.abs(readInt32LE(buf, 18));
  const height = Math.abs(readInt32LE(buf, 22));
  if (width <= 0 || height <= 0) return null;
  return { width, height, mime: "image/bmp" };
}
function probeWebp(buf) {
  if (buf.length < 30) return null;
  const chunk = String.fromCharCode(buf[12], buf[13], buf[14], buf[15]);
  if (chunk === "VP8X") {
    const width = 1 + (buf[24] | buf[25] << 8 | buf[26] << 16);
    const height = 1 + (buf[27] | buf[28] << 8 | buf[29] << 16);
    if (width > 0 && height > 0) return { width, height, mime: "image/webp" };
  } else if (chunk === "VP8L") {
    if (buf[20] !== 47) return null;
    const bits = readUint32LE(buf, 21);
    const width = (bits & 16383) + 1;
    const height = (bits >> 14 & 16383) + 1;
    if (width > 0 && height > 0) return { width, height, mime: "image/webp" };
  } else if (chunk === "VP8 ") {
    if (buf[23] !== 157 || buf[24] !== 1 || buf[25] !== 42) return null;
    const width = readUint16LE(buf, 26) & 16383;
    const height = readUint16LE(buf, 28) & 16383;
    if (width > 0 && height > 0) return { width, height, mime: "image/webp" };
  }
  return null;
}
function probeJpeg(buf) {
  if (buf.length < 4 || buf[0] !== 255 || buf[1] !== 216) return null;
  let offset = 2;
  while (offset + 3 < buf.length) {
    while (offset < buf.length && buf[offset] !== 255) {
      offset += 1;
    }
    while (offset < buf.length && buf[offset] === 255) {
      offset += 1;
    }
    if (offset >= buf.length) break;
    const marker = buf[offset];
    offset += 1;
    if (marker === 216 || marker === 217 || marker === 1 || marker >= 208 && marker <= 215) {
      continue;
    }
    if (marker === 218) {
      break;
    }
    if (offset + 2 > buf.length) break;
    const segLen = readUint16BE(buf, offset);
    if (segLen < 2) break;
    const isSof = marker >= 192 && marker <= 195 || marker >= 197 && marker <= 199 || marker >= 201 && marker <= 203 || marker >= 205 && marker <= 207;
    if (isSof) {
      if (offset + 7 > buf.length) return null;
      const height = readUint16BE(buf, offset + 3);
      const width = readUint16BE(buf, offset + 5);
      if (width > 0 && height > 0) {
        return { width, height, mime: "image/jpeg" };
      }
      return null;
    }
    offset += segLen;
  }
  return null;
}
function probeImageBytes(buf) {
  const mime = detectImageMime(buf);
  switch (mime) {
    case "image/png":
      return probePng(buf);
    case "image/jpeg":
      return probeJpeg(buf);
    case "image/webp":
      return probeWebp(buf);
    case "image/gif":
      return probeGif(buf);
    case "image/bmp":
      return probeBmp(buf);
    default:
      return null;
  }
}
async function probeImageFile(filePath, maxBytes = 65536) {
  const handle = await open(filePath, "r");
  try {
    const buffer = Buffer.allocUnsafe(maxBytes);
    const { bytesRead } = await handle.read(buffer, 0, maxBytes, 0);
    return probeImageBytes(buffer.subarray(0, bytesRead));
  } finally {
    await handle.close();
  }
}

// src/core/path-guard.ts
import { access, realpath, stat } from "node:fs/promises";
import { constants as fsConstants } from "node:fs";
import os from "node:os";
import path from "node:path";
function expandHomePath(rawPath, homeDir = os.homedir()) {
  const trimmed = rawPath.trim();
  if (!trimmed) {
    throw new MangaError("INVALID_PATH", 400, "\u8DEF\u5F84\u4E0D\u80FD\u4E3A\u7A7A");
  }
  if (trimmed.includes("\0")) {
    throw new MangaError("INVALID_PATH", 400, "\u8DEF\u5F84\u5305\u542B\u975E\u6CD5\u7A7A\u5B57\u8282");
  }
  if (trimmed === "~") {
    return path.resolve(homeDir);
  }
  if (trimmed.startsWith("~/") || trimmed.startsWith("~\\")) {
    return path.resolve(homeDir, trimmed.slice(2));
  }
  if (!path.isAbsolute(trimmed)) {
    throw new MangaError("INVALID_PATH", 400, "\u8BF7\u8F93\u5165\u7EDD\u5BF9\u8DEF\u5F84\u6216\u4EE5 ~/ \u5F00\u5934\u7684\u8DEF\u5F84");
  }
  return path.resolve(trimmed);
}
function isPathInside(rootRealPath, candidateRealPath) {
  const root = path.resolve(rootRealPath);
  const candidate = path.resolve(candidateRealPath);
  if (candidate === root) return true;
  const prefix = root.endsWith(path.sep) ? root : `${root}${path.sep}`;
  return candidate.startsWith(prefix);
}
async function resolveCanonicalDirectory(rawPath, homeDir = os.homedir()) {
  const expanded = expandHomePath(rawPath, homeDir);
  let real;
  try {
    real = await realpath(expanded);
  } catch (err) {
    const code = err?.code;
    if (code === "ENOENT" || code === "ENOTDIR") {
      throw new MangaError("NOT_FOUND", 404, `\u76EE\u5F55\u4E0D\u5B58\u5728\uFF1A${expanded}`);
    }
    if (code === "EACCES" || code === "EPERM") {
      throw new MangaError("FORBIDDEN", 403, `\u6CA1\u6709\u76EE\u5F55\u8BBF\u95EE\u6743\u9650\uFF1A${expanded}`);
    }
    throw new MangaError("IO_ERROR", 500, `\u65E0\u6CD5\u8BFB\u53D6\u76EE\u5F55\uFF1A${expanded}`);
  }
  const info = await stat(real);
  if (!info.isDirectory()) {
    throw new MangaError("NOT_A_DIRECTORY", 400, `\u6307\u5B9A\u8DEF\u5F84\u4E0D\u662F\u76EE\u5F55\uFF1A${real}`);
  }
  try {
    await access(real, fsConstants.R_OK);
  } catch {
    throw new MangaError("FORBIDDEN", 403, `\u76EE\u5F55\u4E0D\u53EF\u8BFB\uFF1A${real}`);
  }
  return real;
}
async function assertCanonicalInsideRoot(rootRealPath, targetPath) {
  if (!targetPath || targetPath.includes("\0")) {
    throw new MangaError("INVALID_PATH", 400, "\u76EE\u6807\u8DEF\u5F84\u975E\u6CD5");
  }
  let realRoot;
  try {
    realRoot = await realpath(rootRealPath);
  } catch {
    throw new MangaError("ROOT_UNAVAILABLE", 404, "\u4E66\u5E93\u6839\u76EE\u5F55\u5F53\u524D\u4E0D\u53EF\u8BBF\u95EE");
  }
  let realTarget;
  try {
    realTarget = await realpath(targetPath);
  } catch (err) {
    const code = err?.code;
    if (code === "ENOENT" || code === "ENOTDIR") {
      throw new MangaError("NOT_FOUND", 404, "\u76EE\u6807\u6587\u4EF6\u4E0D\u5B58\u5728\uFF0C\u53EF\u80FD\u5DF2\u88AB\u79FB\u52A8\u6216\u5220\u9664");
    }
    if (code === "EACCES" || code === "EPERM") {
      throw new MangaError("FORBIDDEN", 403, "\u6CA1\u6709\u8BFB\u53D6\u8BE5\u6587\u4EF6\u7684\u6743\u9650");
    }
    throw new MangaError("IO_ERROR", 500, "\u8BFB\u53D6\u76EE\u6807\u6587\u4EF6\u5931\u8D25");
  }
  if (!isPathInside(realRoot, realTarget)) {
    throw new MangaError("PATH_ESCAPE", 403, "\u76EE\u6807\u6587\u4EF6\u8D85\u51FA\u5DF2\u6388\u6743\u7684\u4E66\u5E93\u6839\u76EE\u5F55\u8FB9\u754C");
  }
  return realTarget;
}
function normalizeArchiveEntryName(rawName) {
  const normalized = rawName.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("\0")) return null;
  const parts = normalized.split("/");
  if (parts.some((seg) => seg === "..")) return null;
  return parts.filter((seg) => seg && seg !== ".").join("/");
}

// src/core/tools.ts
import { access as access2 } from "node:fs/promises";
import { constants as fsConstants2 } from "node:fs";
import { execFile } from "node:child_process";
import path2 from "node:path";
var EXTRA_SEARCH_DIRS = process.platform === "darwin" ? ["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin"] : ["/usr/local/bin", "/usr/bin", "/bin"];
async function isExecutable(filePath) {
  try {
    await access2(filePath, fsConstants2.X_OK);
    return true;
  } catch {
    return false;
  }
}
async function findBinary(name, envPath = process.env.PATH ?? "") {
  const seen = /* @__PURE__ */ new Set();
  const dirs = [
    ...envPath.split(path2.delimiter).filter(Boolean),
    ...EXTRA_SEARCH_DIRS
  ];
  const candidates = process.platform === "win32" && !name.endsWith(".exe") ? [name, `${name}.exe`] : [name];
  for (const dir of dirs) {
    if (seen.has(dir)) continue;
    seen.add(dir);
    for (const candidate of candidates) {
      const full = path2.join(dir, candidate);
      if (await isExecutable(full)) {
        return full;
      }
    }
  }
  return null;
}
async function detectTools(envPath) {
  const [pdfinfo, pdftoppm, cwebp, sips] = await Promise.all([
    findBinary("pdfinfo", envPath),
    findBinary("pdftoppm", envPath),
    findBinary("cwebp", envPath),
    process.platform === "darwin" ? findBinary("sips", envPath) : Promise.resolve(null)
  ]);
  return { pdfinfo, pdftoppm, cwebp, sips };
}
function buildCapabilities(tools) {
  const hasPoppler = Boolean(tools.pdfinfo && tools.pdftoppm);
  const imageOptimizer = tools.cwebp ? "cwebp" : tools.sips ? "sips" : "none";
  return {
    cbz: true,
    cbr: true,
    pdf: hasPoppler,
    pdfEngine: hasPoppler ? "poppler" : "missing",
    imageOptimizer
  };
}
var Semaphore = class {
  active = 0;
  waiters = [];
  max;
  constructor(max) {
    this.max = Math.max(1, max);
  }
  async run(fn) {
    if (this.active >= this.max) {
      await new Promise((resolve) => this.waiters.push(resolve));
    }
    this.active += 1;
    try {
      return await fn();
    } finally {
      this.active -= 1;
      const next = this.waiters.shift();
      if (next) next();
    }
  }
};
function runBinary(binaryPath, args, options = {}) {
  const timeoutMs = options.timeoutMs ?? 25e3;
  const maxBuffer = options.maxBuffer ?? 16 * 1024 * 1024;
  return new Promise((resolve, reject) => {
    execFile(
      binaryPath,
      args,
      {
        encoding: "buffer",
        shell: false,
        timeout: timeoutMs,
        maxBuffer
      },
      (err, stdout, stderr) => {
        if (err) {
          const stderrText = Buffer.isBuffer(stderr) ? stderr.toString("utf8").trim() : String(stderr ?? "").trim();
          const timedOut = Boolean(err.killed);
          reject(
            new MangaError(
              timedOut ? "TOOL_TIMEOUT" : "TOOL_FAILED",
              timedOut ? 504 : 422,
              stderrText || err.message || "\u5916\u90E8\u56FE\u50CF\u5904\u7406\u5DE5\u5177\u6267\u884C\u5931\u8D25"
            )
          );
          return;
        }
        resolve({
          stdout: Buffer.isBuffer(stdout) ? stdout : Buffer.from(stdout ?? ""),
          stderr: Buffer.isBuffer(stderr) ? stderr.toString("utf8") : String(stderr ?? "")
        });
      }
    );
  });
}

// src/core/cbr-reader.ts
var MAX_CBR_ENTRIES = 5e3;
var MAX_CBR_ENTRY_BYTES = 32 * 1024 * 1024;
var MAX_CBR_SOLID_TOTAL_BYTES = 512 * 1024 * 1024;
var unrarMutex = new Semaphore(1);
var cachedWasmBinary = null;
var catalogCache = /* @__PURE__ */ new Map();
var unpackInFlight = /* @__PURE__ */ new Map();
async function loadUnrarWasm() {
  if (cachedWasmBinary) return cachedWasmBinary;
  const selfDir = path3.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path3.join(selfDir, "unrar.wasm"),
    path3.resolve(selfDir, "../../service/unrar.wasm"),
    path3.resolve(selfDir, "../../node_modules/node-unrar-js/dist/js/unrar.wasm")
  ];
  for (const candidate of candidates) {
    try {
      const buf = await readFile(candidate);
      cachedWasmBinary = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      return cachedWasmBinary;
    } catch {
    }
  }
  throw new MangaError("CBR_ENGINE_MISSING", 500, "\u7F3A\u5C11\u5185\u7F6E RAR \u89E3\u6790\u7EC4\u4EF6 unrar.wasm");
}
function mapUnrarError(err) {
  if (err instanceof MangaError) return err;
  const reason = err?.reason ?? "";
  if (reason === "ERAR_MISSING_PASSWORD" || reason === "ERAR_BAD_PASSWORD") {
    return new MangaError("ARCHIVE_ENCRYPTED", 422, "\u6682\u4E0D\u652F\u6301\u52A0\u5BC6\u7684 CBR/RAR \u6F2B\u753B\u5305");
  }
  if (reason === "ERAR_BAD_ARCHIVE" || reason === "ERAR_BAD_DATA" || reason === "ERAR_UNKNOWN_FORMAT") {
    return new MangaError("ARCHIVE_CORRUPT", 422, "CBR/RAR \u5F52\u6863\u5DF2\u635F\u574F\u6216\u683C\u5F0F\u65E0\u6548");
  }
  const message = err instanceof Error ? err.message : "CBR/RAR \u89E3\u6790\u5931\u8D25";
  return new MangaError("ARCHIVE_CORRUPT", 422, message);
}
async function readCbrCatalog(filePath) {
  const info = await stat2(filePath);
  const signature = `${info.size}:${Math.round(info.mtimeMs)}`;
  const cached = catalogCache.get(filePath);
  if (cached && cached.signature === signature) {
    return cached.catalog;
  }
  const wasmBinary = await loadUnrarWasm();
  const catalog = await unrarMutex.run(async () => {
    try {
      const extractor = await (0, import_node_unrar_js.createExtractorFromFile)({
        wasmBinary,
        filepath: filePath
      });
      const list = extractor.getFileList();
      if (list.arcHeader.flags.headerEncrypted) {
        throw new MangaError("ARCHIVE_ENCRYPTED", 422, "\u6682\u4E0D\u652F\u6301\u76EE\u5F55\u52A0\u5BC6\u7684 CBR/RAR \u6F2B\u753B\u5305");
      }
      const entries = [];
      let encryptedCount = 0;
      let seenCount = 0;
      let anySolid = Boolean(list.arcHeader.flags.solid);
      for (const header of list.fileHeaders) {
        seenCount += 1;
        if (seenCount > MAX_CBR_ENTRIES) {
          throw new MangaError(
            "ARCHIVE_TOO_MANY_ENTRIES",
            413,
            `CBR \u5F52\u6863\u6761\u76EE\u8FC7\u591A\uFF08\u8D85\u8FC7 ${MAX_CBR_ENTRIES} \u6761\u4E0A\u9650\uFF09`
          );
        }
        if (header.flags.directory) continue;
        const safeName = normalizeArchiveEntryName(header.name);
        if (!safeName || !isImageFilename(safeName)) continue;
        if (header.flags.encrypted) {
          encryptedCount += 1;
          continue;
        }
        if (header.flags.solid) anySolid = true;
        entries.push({
          rawName: header.name,
          name: safeName,
          mime: mimeFromExtension(safeName),
          size: header.unpSize,
          solid: header.flags.solid
        });
      }
      entries.sort((a, b) => compareNatural(a.name, b.name));
      return {
        signature,
        isSolid: anySolid,
        entries,
        encryptedCount
      };
    } catch (err) {
      throw mapUnrarError(err);
    }
  });
  if (catalogCache.size >= 32) {
    const oldest = catalogCache.keys().next().value;
    if (oldest !== void 0) catalogCache.delete(oldest);
  }
  catalogCache.set(filePath, { signature, catalog });
  return catalog;
}
function safeFlatName(index) {
  return `p${String(index).padStart(6, "0")}.bin`;
}
async function exists(filePath) {
  try {
    await access3(filePath);
    return true;
  } catch {
    return false;
  }
}
async function ensureSolidUnpacked(filePath, catalog, cache) {
  const dirKey = cache.hashKey(["cbr-solid", filePath, catalog.signature]);
  const targetDir = await cache.getCbrDir(dirKey);
  const readyMarker = path3.join(targetDir, ".ready");
  if (await exists(readyMarker)) {
    return targetDir;
  }
  const pending = unpackInFlight.get(dirKey);
  if (pending) return pending;
  const task = (async () => {
    let totalBytes = 0;
    const allowedMap = /* @__PURE__ */ new Map();
    for (let i = 0; i < catalog.entries.length; i += 1) {
      const entry = catalog.entries[i];
      if (entry.size > MAX_CBR_ENTRY_BYTES) {
        throw new MangaError("PAGE_TOO_LARGE", 413, `CBR \u4E2D\u5B58\u5728\u8D85\u8FC7\u5355\u9875\u5927\u5C0F\u4E0A\u9650\u7684\u56FE\u7247\uFF1A${entry.name}`);
      }
      totalBytes += entry.size;
      if (totalBytes > MAX_CBR_SOLID_TOTAL_BYTES) {
        throw new MangaError(
          "ARCHIVE_TOO_LARGE",
          413,
          `\u56FA\u5B9E CBR \u89E3\u5305\u603B\u5927\u5C0F\u8D85\u8FC7\u4E0A\u9650\uFF08${Math.round(MAX_CBR_SOLID_TOTAL_BYTES / (1024 * 1024))} MiB\uFF09`
        );
      }
      allowedMap.set(entry.rawName, safeFlatName(i));
    }
    const wasmBinary = await loadUnrarWasm();
    await unrarMutex.run(async () => {
      try {
        const extractor = await (0, import_node_unrar_js.createExtractorFromFile)({
          wasmBinary,
          filepath: filePath,
          targetPath: targetDir,
          filenameTransform: (name) => allowedMap.get(name) ?? "__ignored__.bin"
        });
        const extracted = extractor.extract({
          files: (header) => allowedMap.has(header.name)
        });
        for (const _file of extracted.files) {
        }
      } catch (err) {
        throw mapUnrarError(err);
      }
    });
    await writeFile(readyMarker, catalog.signature, { mode: 384 });
    cache.schedulePrune("cbr");
    return targetDir;
  })();
  unpackInFlight.set(dirKey, task);
  try {
    return await task;
  } finally {
    unpackInFlight.delete(dirKey);
  }
}
async function extractCbrPageFile(filePath, catalog, pageIndex, cache) {
  const entry = catalog.entries[pageIndex];
  if (!entry) {
    throw new MangaError("NOT_FOUND", 404, `\u9875\u7801\u8D8A\u754C\uFF1A${pageIndex}`);
  }
  if (entry.size > MAX_CBR_ENTRY_BYTES) {
    throw new MangaError("PAGE_TOO_LARGE", 413, "\u5355\u9875\u56FE\u7247\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650");
  }
  if (catalog.isSolid) {
    const dir = await ensureSolidUnpacked(filePath, catalog, cache);
    const outPath2 = path3.join(dir, safeFlatName(pageIndex));
    if (!await exists(outPath2)) {
      throw new MangaError("ARCHIVE_CORRUPT", 422, "\u65E0\u6CD5\u4ECE\u56FA\u5B9E CBR \u4E2D\u63D0\u53D6\u6307\u5B9A\u9875\u9762");
    }
    return outPath2;
  }
  const dirKey = cache.hashKey(["cbr-page", filePath, catalog.signature]);
  const targetDir = await cache.getCbrDir(dirKey);
  const flatName = safeFlatName(pageIndex);
  const outPath = path3.join(targetDir, flatName);
  if (await exists(outPath)) {
    return outPath;
  }
  const wasmBinary = await loadUnrarWasm();
  await unrarMutex.run(async () => {
    if (await exists(outPath)) return;
    try {
      const extractor = await (0, import_node_unrar_js.createExtractorFromFile)({
        wasmBinary,
        filepath: filePath,
        targetPath: targetDir,
        filenameTransform: () => flatName
      });
      const extracted = extractor.extract({
        files: [entry.rawName]
      });
      for (const _file of extracted.files) {
      }
    } catch (err) {
      throw mapUnrarError(err);
    }
  });
  if (!await exists(outPath)) {
    throw new MangaError("ARCHIVE_CORRUPT", 422, "\u65E0\u6CD5\u4ECE CBR \u4E2D\u63D0\u53D6\u6307\u5B9A\u9875\u9762");
  }
  cache.schedulePrune("cbr");
  return outPath;
}
async function readCbrPageBytes(filePath, catalog, pageIndex, cache) {
  const pageFile = await extractCbrPageFile(filePath, catalog, pageIndex, cache);
  const info = await stat2(pageFile);
  if (info.size > MAX_CBR_ENTRY_BYTES) {
    throw new MangaError("PAGE_TOO_LARGE", 413, "\u89E3\u538B\u540E\u7684\u9875\u9762\u8D85\u51FA\u5927\u5C0F\u4E0A\u9650");
  }
  return readFile(pageFile);
}
async function probeCbrPageDimensions(filePath, catalog, pageIndex, cache) {
  try {
    const pageFile = await extractCbrPageFile(filePath, catalog, pageIndex, cache);
    return await probeImageFile(pageFile);
  } catch {
    return null;
  }
}

// src/core/image-optimizer.ts
import { randomBytes } from "node:crypto";
import { mkdir, readFile as readFile2, rm, writeFile as writeFile2 } from "node:fs/promises";
import path4 from "node:path";

// src/shared/types.ts
var DEFAULT_GLOBAL_PREFERENCES = {
  defaultMode: "strip",
  defaultDirection: "rtl",
  defaultFit: "width",
  stripMaxWidthPct: 86,
  darkCanvas: true,
  preloadCount: 2,
  privacyMode: false,
  privacyStyle: "mosaic",
  privacyMaskTitle: false
};
var QUALITY_MAX_WIDTH = {
  saver: 1080,
  balanced: 1600,
  original: null
};

// src/core/image-optimizer.ts
var optimizerSemaphore = new Semaphore(2);
var CWEBP_SUPPORTED_INPUTS = /* @__PURE__ */ new Set(["image/jpeg", "image/png", "image/webp"]);
var EXT_FOR_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/bmp": ".bmp",
  "image/avif": ".avif"
};
function qualityPresetParams(preset) {
  switch (preset) {
    case "saver":
      return { targetMaxWidth: QUALITY_MAX_WIDTH.saver, webpQuality: 78, jpegQuality: 80 };
    case "balanced":
      return { targetMaxWidth: QUALITY_MAX_WIDTH.balanced, webpQuality: 84, jpegQuality: 85 };
    case "original":
      return { targetMaxWidth: null, webpQuality: 90, jpegQuality: 92 };
  }
}
async function optimizeImageBytes(rawBytes, options) {
  const rawMime = detectImageMime(rawBytes) ?? "application/octet-stream";
  if (!rawMime.startsWith("image/")) {
    return { bytes: rawBytes, mime: rawMime, optimized: false };
  }
  if (options.targetMaxWidth === null && !options.forceReencode) {
    return { bytes: rawBytes, mime: rawMime, optimized: false };
  }
  if (rawMime === "image/gif" && !options.forceReencode && isAnimatedGif(rawBytes)) {
    return { bytes: rawBytes, mime: rawMime, optimized: false };
  }
  const dims = probeImageBytes(rawBytes);
  const needsResize = Boolean(
    dims && options.targetMaxWidth !== null && dims.width > options.targetMaxWidth
  );
  if (!options.forceReencode && !needsResize && rawBytes.byteLength <= 320 * 1024 && (rawMime === "image/webp" || rawMime === "image/jpeg")) {
    return { bytes: rawBytes, mime: rawMime, optimized: false };
  }
  const canUseCwebp = Boolean(options.tools.cwebp && CWEBP_SUPPORTED_INPUTS.has(rawMime));
  const canUseSips = Boolean(options.tools.sips);
  if (!canUseCwebp && !canUseSips) {
    return { bytes: rawBytes, mime: rawMime, optimized: false };
  }
  await mkdir(options.workDir, { recursive: true, mode: 448 });
  const token2 = randomBytes(8).toString("hex");
  const inExt = EXT_FOR_MIME[rawMime] ?? ".img";
  const inFile = path4.join(options.workDir, `in-${token2}${inExt}`);
  const outFile = path4.join(options.workDir, `out-${token2}${canUseCwebp ? ".webp" : ".jpg"}`);
  try {
    await writeFile2(inFile, rawBytes, { mode: 384 });
    let encoded;
    let outMime;
    if (canUseCwebp) {
      const args = ["-quiet", "-mt", "-q", String(options.webpQuality)];
      if (needsResize && options.targetMaxWidth !== null) {
        args.push("-resize", String(options.targetMaxWidth), "0");
      }
      args.push("-o", outFile, "--", inFile);
      await optimizerSemaphore.run(
        () => runBinary(options.tools.cwebp, args, { timeoutMs: 2e4 })
      );
      encoded = await readFile2(outFile);
      outMime = "image/webp";
    } else {
      const args = [];
      if (needsResize && options.targetMaxWidth !== null) {
        args.push("--resampleWidth", String(options.targetMaxWidth));
      }
      args.push(
        "-s",
        "format",
        "jpeg",
        "-s",
        "formatOptions",
        String(options.jpegQuality),
        inFile,
        "--out",
        outFile
      );
      await optimizerSemaphore.run(
        () => runBinary(options.tools.sips, args, { timeoutMs: 2e4 })
      );
      encoded = await readFile2(outFile);
      outMime = "image/jpeg";
    }
    if (!needsResize && encoded.byteLength >= rawBytes.byteLength) {
      return { bytes: rawBytes, mime: rawMime, optimized: false };
    }
    return { bytes: encoded, mime: outMime, optimized: true };
  } catch {
    return { bytes: rawBytes, mime: rawMime, optimized: false };
  } finally {
    await Promise.all([
      rm(inFile, { force: true }).catch(() => void 0),
      rm(outFile, { force: true }).catch(() => void 0)
    ]);
  }
}

// src/core/pdf-reader.ts
import { randomBytes as randomBytes2 } from "node:crypto";
import { mkdir as mkdir2, readFile as readFile3, rm as rm2, stat as stat3 } from "node:fs/promises";
import path5 from "node:path";
var pdfInfoSemaphore = new Semaphore(4);
var pdfRenderSemaphore = new Semaphore(2);
var pdfCatalogCache = /* @__PURE__ */ new Map();
var PDF_RENDER_WIDTH = {
  saver: 1080,
  balanced: 1600,
  original: 2200
};
var PDF_JPEG_QUALITY = {
  saver: 80,
  balanced: 85,
  original: 92
};
function parsePdfInfoOutput(text) {
  let pageCount = 0;
  let defaultSize = { width: 595, height: 842 };
  const pageSizes = /* @__PURE__ */ new Map();
  const pageRots = /* @__PURE__ */ new Map();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    const pagesMatch = /^Pages:\s+(\d+)/i.exec(line);
    if (pagesMatch) {
      pageCount = Number(pagesMatch[1]);
      continue;
    }
    const singleSize = /^Page size:\s+([\d.]+)\s*x\s*([\d.]+)/i.exec(line);
    if (singleSize) {
      const width = Math.round(Number(singleSize[1]));
      const height = Math.round(Number(singleSize[2]));
      if (width > 0 && height > 0) defaultSize = { width, height };
      continue;
    }
    const perPageSize = /^Page\s+(\d+)\s+size:\s+([\d.]+)\s*x\s*([\d.]+)/i.exec(line);
    if (perPageSize) {
      const p = Number(perPageSize[1]);
      const width = Math.round(Number(perPageSize[2]));
      const height = Math.round(Number(perPageSize[3]));
      if (p > 0 && width > 0 && height > 0) {
        pageSizes.set(p, { width, height });
      }
      continue;
    }
    const perPageRot = /^Page\s+(\d+)\s+rot:\s+(-?\d+)/i.exec(line);
    if (perPageRot) {
      const p = Number(perPageRot[1]);
      const rot = (Number(perPageRot[2]) % 360 + 360) % 360;
      if (p > 0) pageRots.set(p, rot);
    }
  }
  return { pageCount, defaultSize, pageSizes, pageRots };
}
async function readPdfCatalog(filePath, tools) {
  if (!tools.pdfinfo || !tools.pdftoppm) {
    throw new MangaError(
      "PDF_ENGINE_MISSING",
      422,
      "\u672A\u68C0\u6D4B\u5230 Poppler\uFF08pdfinfo/pdftoppm\uFF09\uFF0C\u8BF7\u5728\u5BBF\u4E3B\u673A\u5B89\u88C5 poppler \u540E\u9605\u8BFB PDF\uFF08\u5982 macOS \u6267\u884C brew install poppler\uFF09"
    );
  }
  const info = await stat3(filePath);
  const signature = `${info.size}:${Math.round(info.mtimeMs)}`;
  const cached = pdfCatalogCache.get(filePath);
  if (cached && cached.signature === signature) {
    return cached.catalog;
  }
  const headRes = await pdfInfoSemaphore.run(
    () => runBinary(tools.pdfinfo, ["--", filePath], { timeoutMs: 15e3 })
  );
  const parsedHead = parsePdfInfoOutput(headRes.stdout.toString("utf8"));
  const pageCount = parsedHead.pageCount;
  if (!Number.isInteger(pageCount) || pageCount <= 0) {
    throw new MangaError("ARCHIVE_CORRUPT", 422, "\u65E0\u6CD5\u8BFB\u53D6 PDF \u9875\u6570\uFF0C\u6587\u4EF6\u53EF\u80FD\u5DF2\u635F\u574F\u6216\u53D7\u5BC6\u7801\u4FDD\u62A4");
  }
  let sizeSource = parsedHead;
  if (pageCount > 1 && pageCount <= 600) {
    try {
      const detailRes = await pdfInfoSemaphore.run(
        () => runBinary(tools.pdfinfo, ["-f", "1", "-l", String(pageCount), "--", filePath], {
          timeoutMs: 2e4
        })
      );
      sizeSource = parsePdfInfoOutput(detailRes.stdout.toString("utf8"));
    } catch {
    }
  }
  const pages = [];
  for (let i = 1; i <= pageCount; i += 1) {
    const base = sizeSource.pageSizes.get(i) ?? parsedHead.defaultSize;
    const rot = sizeSource.pageRots.get(i) ?? 0;
    const swapped = rot === 90 || rot === 270;
    pages.push({
      index: i - 1,
      width: swapped ? base.height : base.width,
      height: swapped ? base.width : base.height
    });
  }
  const catalog = { signature, pageCount, pages };
  if (pdfCatalogCache.size >= 48) {
    const oldest = pdfCatalogCache.keys().next().value;
    if (oldest !== void 0) pdfCatalogCache.delete(oldest);
  }
  pdfCatalogCache.set(filePath, { signature, catalog });
  return catalog;
}
async function renderPdfPage(filePath, pageIndex, options) {
  const { tools, workDir } = options;
  if (!tools.pdftoppm) {
    throw new MangaError(
      "PDF_ENGINE_MISSING",
      422,
      "\u672A\u68C0\u6D4B\u5230 pdftoppm\uFF0C\u8BF7\u5728\u5BBF\u4E3B\u673A\u5B89\u88C5 poppler \u540E\u9605\u8BFB PDF"
    );
  }
  const pageNum = pageIndex + 1;
  if (!Number.isInteger(pageNum) || pageNum < 1) {
    throw new MangaError("INVALID_PAGE", 400, "\u9875\u7801\u65E0\u6548");
  }
  const preset = options.quality ?? "balanced";
  const targetWidth = Math.max(200, Math.min(3200, Math.round(options.targetWidth ?? PDF_RENDER_WIDTH[preset])));
  const jpegQuality = Math.max(50, Math.min(95, Math.round(options.jpegQuality ?? PDF_JPEG_QUALITY[preset])));
  await mkdir2(workDir, { recursive: true, mode: 448 });
  const prefix = path5.join(workDir, `pdf-${randomBytes2(8).toString("hex")}`);
  const outFile = `${prefix}.jpg`;
  try {
    await pdfRenderSemaphore.run(
      () => runBinary(
        tools.pdftoppm,
        [
          "-f",
          String(pageNum),
          "-l",
          String(pageNum),
          "-singlefile",
          "-jpeg",
          "-jpegopt",
          `quality=${jpegQuality}`,
          "-scale-to-x",
          String(targetWidth),
          "-scale-to-y",
          "-1",
          "--",
          filePath,
          prefix
        ],
        { timeoutMs: 45e3 }
      )
    );
    return await readFile3(outFile);
  } finally {
    await rm2(outFile, { force: true }).catch(() => void 0);
  }
}

// src/core/zip-reader.ts
import { open as open2, stat as stat4 } from "node:fs/promises";
import { createInflateRaw } from "node:zlib";
var MAX_ZIP_ENTRIES = 5e3;
var MAX_ZIP_ENTRY_BYTES = 32 * 1024 * 1024;
var EOCD_SIG = 101010256;
var ZIP64_LOCATOR_SIG = 117853008;
var ZIP64_EOCD_SIG = 101075792;
var CD_ENTRY_SIG = 33639248;
var LOCAL_HEADER_SIG = 67324752;
var catalogCache2 = /* @__PURE__ */ new Map();
var CATALOG_CACHE_MAX = 48;
function setCachedCatalog(filePath, node) {
  if (catalogCache2.has(filePath)) catalogCache2.delete(filePath);
  catalogCache2.set(filePath, node);
  if (catalogCache2.size > CATALOG_CACHE_MAX) {
    const oldestKey = catalogCache2.keys().next().value;
    if (oldestKey !== void 0) catalogCache2.delete(oldestKey);
  }
}
function decodeZipEntryName(raw, flags) {
  const isUtf8 = (flags & 2048) !== 0;
  if (isUtf8) return raw.toString("utf8");
  const utf8 = raw.toString("utf8");
  if (!utf8.includes("\uFFFD")) return utf8;
  try {
    return new TextDecoder("gb18030", { fatal: false }).decode(raw);
  } catch {
    return raw.toString("latin1");
  }
}
function parseZip64Extra(extra, uncomp32, comp32, offset32) {
  let uncompressedSize = uncomp32;
  let compressedSize = comp32;
  let localHeaderOffset = offset32;
  let pos = 0;
  while (pos + 4 <= extra.length) {
    const headerId = extra.readUInt16LE(pos);
    const dataSize = extra.readUInt16LE(pos + 2);
    pos += 4;
    if (pos + dataSize > extra.length) break;
    if (headerId === 1) {
      let cursor = pos;
      if (uncomp32 === 4294967295 && cursor + 8 <= pos + dataSize) {
        uncompressedSize = Number(extra.readBigUInt64LE(cursor));
        cursor += 8;
      }
      if (comp32 === 4294967295 && cursor + 8 <= pos + dataSize) {
        compressedSize = Number(extra.readBigUInt64LE(cursor));
        cursor += 8;
      }
      if (offset32 === 4294967295 && cursor + 8 <= pos + dataSize) {
        localHeaderOffset = Number(extra.readBigUInt64LE(cursor));
      }
      break;
    }
    pos += dataSize;
  }
  return { uncompressedSize, compressedSize, localHeaderOffset };
}
async function readZipCatalog(filePath) {
  const info = await stat4(filePath);
  const signature = `${info.size}:${Math.round(info.mtimeMs)}`;
  const cached = catalogCache2.get(filePath);
  if (cached && cached.signature === signature) {
    return cached.catalog;
  }
  if (info.size < 22) {
    throw new MangaError("ARCHIVE_CORRUPT", 422, "CBZ/ZIP \u6587\u4EF6\u8FC7\u5C0F\u6216\u5DF2\u635F\u574F");
  }
  const handle = await open2(filePath, "r");
  try {
    const tailLen = Math.min(info.size, 65557);
    const tailOffset = info.size - tailLen;
    const tailBuf = Buffer.allocUnsafe(tailLen);
    await handle.read(tailBuf, 0, tailLen, tailOffset);
    let eocdPos = -1;
    for (let i = tailLen - 22; i >= 0; i -= 1) {
      if (tailBuf.readUInt32LE(i) === EOCD_SIG) {
        const commentLen = tailBuf.readUInt16LE(i + 20);
        if (i + 22 + commentLen === tailLen) {
          eocdPos = i;
          break;
        }
      }
    }
    if (eocdPos < 0) {
      throw new MangaError("ARCHIVE_CORRUPT", 422, "\u65E0\u6CD5\u8BC6\u522B\u7684 CBZ/ZIP \u5F52\u6863\u5C3E\u8BB0\u5F55");
    }
    let cdEntries = tailBuf.readUInt16LE(eocdPos + 10);
    let cdSize = tailBuf.readUInt32LE(eocdPos + 12);
    let cdOffset = tailBuf.readUInt32LE(eocdPos + 16);
    if ((cdEntries === 65535 || cdSize === 4294967295 || cdOffset === 4294967295) && eocdPos >= 20 && tailBuf.readUInt32LE(eocdPos - 20) === ZIP64_LOCATOR_SIG) {
      const zip64EocdOffset = Number(tailBuf.readBigUInt64LE(eocdPos - 12));
      if (zip64EocdOffset >= 0 && zip64EocdOffset + 56 <= info.size) {
        const z64 = Buffer.allocUnsafe(56);
        await handle.read(z64, 0, 56, zip64EocdOffset);
        if (z64.readUInt32LE(0) === ZIP64_EOCD_SIG) {
          cdEntries = Number(z64.readBigUInt64LE(32));
          cdSize = Number(z64.readBigUInt64LE(40));
          cdOffset = Number(z64.readBigUInt64LE(48));
        }
      }
    }
    if (cdEntries > MAX_ZIP_ENTRIES) {
      throw new MangaError(
        "ARCHIVE_TOO_MANY_ENTRIES",
        413,
        `\u5F52\u6863\u6761\u76EE\u8FC7\u591A\uFF08${cdEntries} \u6761\uFF0C\u4E0A\u9650 ${MAX_ZIP_ENTRIES}\uFF09`
      );
    }
    if (cdSize > 32 * 1024 * 1024 || cdOffset < 0 || cdOffset + cdSize > info.size) {
      throw new MangaError("ARCHIVE_CORRUPT", 422, "CBZ/ZIP \u4E2D\u592E\u76EE\u5F55\u533A\u57DF\u635F\u574F\u6216\u8D8A\u754C");
    }
    const cdBuf = Buffer.allocUnsafe(cdSize);
    await handle.read(cdBuf, 0, cdSize, cdOffset);
    const entries = [];
    let encryptedCount = 0;
    let pos = 0;
    let parsed = 0;
    while (pos + 46 <= cdBuf.length && parsed < cdEntries) {
      if (cdBuf.readUInt32LE(pos) !== CD_ENTRY_SIG) {
        throw new MangaError("ARCHIVE_CORRUPT", 422, "CBZ/ZIP \u4E2D\u592E\u76EE\u5F55\u8BB0\u5F55\u7B7E\u540D\u65E0\u6548");
      }
      const flags = cdBuf.readUInt16LE(pos + 8);
      const method = cdBuf.readUInt16LE(pos + 10);
      const comp32 = cdBuf.readUInt32LE(pos + 20);
      const uncomp32 = cdBuf.readUInt32LE(pos + 24);
      const nameLen = cdBuf.readUInt16LE(pos + 28);
      const extraLen = cdBuf.readUInt16LE(pos + 30);
      const commentLen = cdBuf.readUInt16LE(pos + 32);
      const offset32 = cdBuf.readUInt32LE(pos + 42);
      const nameStart = pos + 46;
      const extraStart = nameStart + nameLen;
      const nextPos = extraStart + extraLen + commentLen;
      if (nextPos > cdBuf.length) {
        throw new MangaError("ARCHIVE_CORRUPT", 422, "CBZ/ZIP \u4E2D\u592E\u76EE\u5F55\u8BB0\u5F55\u88AB\u622A\u65AD");
      }
      const rawName = decodeZipEntryName(cdBuf.subarray(nameStart, extraStart), flags);
      const isDir = rawName.endsWith("/");
      if (!isDir) {
        const safeName = normalizeArchiveEntryName(rawName);
        if (safeName && isImageFilename(safeName)) {
          if ((flags & 1) !== 0) {
            encryptedCount += 1;
          } else {
            const extraBuf = cdBuf.subarray(extraStart, extraStart + extraLen);
            const sizes = parseZip64Extra(extraBuf, uncomp32, comp32, offset32);
            entries.push({
              name: safeName,
              mime: mimeFromExtension(safeName),
              method,
              flags,
              compressedSize: sizes.compressedSize,
              uncompressedSize: sizes.uncompressedSize,
              localHeaderOffset: sizes.localHeaderOffset
            });
          }
        }
      }
      pos = nextPos;
      parsed += 1;
    }
    entries.sort((a, b) => compareNatural(a.name, b.name));
    const catalog = { signature, entries, encryptedCount };
    setCachedCatalog(filePath, { signature, catalog });
    return catalog;
  } finally {
    await handle.close();
  }
}
async function readCompressedPayload(filePath, entry) {
  if ((entry.flags & 1) !== 0) {
    throw new MangaError("ARCHIVE_ENCRYPTED", 422, "\u6682\u4E0D\u652F\u6301\u52A0\u5BC6\u7684 CBZ/ZIP \u6F2B\u753B\u5305");
  }
  if (entry.method !== 0 && entry.method !== 8) {
    throw new MangaError(
      "ARCHIVE_UNSUPPORTED_METHOD",
      422,
      `\u4E0D\u652F\u6301\u7684 ZIP \u538B\u7F29\u7B97\u6CD5\uFF08method=${entry.method}\uFF09`
    );
  }
  if (entry.uncompressedSize > MAX_ZIP_ENTRY_BYTES || entry.compressedSize > MAX_ZIP_ENTRY_BYTES) {
    throw new MangaError(
      "PAGE_TOO_LARGE",
      413,
      `\u5355\u9875\u56FE\u7247\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650\uFF08\u6700\u5927 ${Math.round(MAX_ZIP_ENTRY_BYTES / (1024 * 1024))} MiB\uFF09`
    );
  }
  const handle = await open2(filePath, "r");
  try {
    const header = Buffer.allocUnsafe(30);
    const { bytesRead } = await handle.read(header, 0, 30, entry.localHeaderOffset);
    if (bytesRead < 30 || header.readUInt32LE(0) !== LOCAL_HEADER_SIG) {
      throw new MangaError("ARCHIVE_CORRUPT", 422, "CBZ/ZIP \u5C40\u90E8\u6587\u4EF6\u5934\u635F\u574F");
    }
    const localNameLen = header.readUInt16LE(26);
    const localExtraLen = header.readUInt16LE(28);
    const dataOffset = entry.localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compBuf = Buffer.allocUnsafe(entry.compressedSize);
    const readRes = await handle.read(compBuf, 0, entry.compressedSize, dataOffset);
    if (readRes.bytesRead < entry.compressedSize) {
      throw new MangaError("ARCHIVE_CORRUPT", 422, "CBZ/ZIP \u9875\u9762\u6570\u636E\u4E0D\u5B8C\u6574");
    }
    return compBuf;
  } finally {
    await handle.close();
  }
}
function inflateBounded(compressed, maxBytes, stopAtPrefix = false) {
  return new Promise((resolve, reject) => {
    const inflater = createInflateRaw();
    const chunks = [];
    let total = 0;
    let settled = false;
    const finish = (buf) => {
      if (settled) return;
      settled = true;
      inflater.destroy();
      resolve(buf);
    };
    const fail = (err) => {
      if (settled) return;
      settled = true;
      inflater.destroy();
      reject(err);
    };
    inflater.on("data", (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxBytes) {
        if (stopAtPrefix) {
          const keep = chunk.length - (total - maxBytes);
          if (keep > 0) chunks.push(chunk.subarray(0, keep));
          finish(Buffer.concat(chunks));
          return;
        }
        fail(
          new MangaError(
            "PAGE_TOO_LARGE",
            413,
            `ZIP \u9875\u9762\u89E3\u538B\u540E\u8D85\u51FA\u4F53\u79EF\u4E0A\u9650\uFF08>${Math.round(maxBytes / (1024 * 1024))} MiB\uFF0C\u5DF2\u4E2D\u6B62\u4FDD\u62A4\uFF09`
          )
        );
        return;
      }
      chunks.push(chunk);
    });
    inflater.on("end", () => finish(Buffer.concat(chunks)));
    inflater.on(
      "error",
      () => fail(new MangaError("ARCHIVE_CORRUPT", 422, "CBZ/ZIP \u9875\u9762\u6D41\u89E3\u538B\u5931\u8D25\uFF0C\u6587\u4EF6\u53EF\u80FD\u5DF2\u635F\u574F"))
    );
    inflater.end(compressed);
  });
}
async function extractZipEntry(filePath, entry, maxBytes = MAX_ZIP_ENTRY_BYTES) {
  const compBuf = await readCompressedPayload(filePath, entry);
  if (entry.method === 0) {
    if (compBuf.length > maxBytes) {
      throw new MangaError("PAGE_TOO_LARGE", 413, "\u5355\u9875\u56FE\u7247\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650");
    }
    return compBuf;
  }
  return inflateBounded(compBuf, maxBytes, false);
}
async function probeZipEntryDimensions(filePath, entry) {
  try {
    const compBuf = await readCompressedPayload(filePath, entry);
    if (entry.method === 0) {
      return probeImageBytes(compBuf.subarray(0, Math.min(compBuf.length, 65536)));
    }
    const prefix = await inflateBounded(compBuf, 65536, true);
    return probeImageBytes(prefix);
  } catch {
    return null;
  }
}

// src/core/adapter.ts
var inFlightPages = /* @__PURE__ */ new Map();
function dedupePageWork(key, work) {
  const existing = inFlightPages.get(key);
  if (existing) return existing;
  const promise = work().finally(() => {
    inFlightPages.delete(key);
  });
  inFlightPages.set(key, promise);
  return promise;
}
async function listFolderImageFiles(chapter) {
  const dirReal = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
  const entries = await readdir(dirReal, { withFileTypes: true });
  const images = [];
  for (const entry of entries) {
    if (!isImageFilename(entry.name)) continue;
    const candidate = path6.join(dirReal, entry.name);
    let realTarget;
    let info;
    try {
      const linfo = await lstat(candidate);
      if (linfo.isSymbolicLink()) {
        realTarget = await realpath2(candidate);
        if (!isPathInside(chapter.rootRealPath, realTarget)) continue;
        info = await stat5(realTarget);
      } else {
        realTarget = candidate;
        info = linfo;
      }
    } catch {
      continue;
    }
    if (!info.isFile()) continue;
    images.push({
      name: entry.name,
      fullPath: realTarget,
      size: info.size,
      mtimeMs: info.mtimeMs
    });
  }
  images.sort((a, b) => compareNatural(a.name, b.name));
  return images;
}
async function serveOptimizedOrCached(cacheKeyParts, quality, ctx, loadRaw) {
  const cacheKey = ctx.cache.hashKey(cacheKeyParts);
  if (quality !== "original") {
    const cached = await ctx.cache.getFile("pages", cacheKey);
    if (cached) {
      return {
        bytes: cached,
        mime: detectImageMime(cached) ?? "application/octet-stream"
      };
    }
  }
  return dedupePageWork(cacheKey, async () => {
    const raw = await loadRaw();
    const params = qualityPresetParams(quality);
    const optimized = await optimizeImageBytes(raw.bytes, {
      targetMaxWidth: params.targetMaxWidth,
      webpQuality: params.webpQuality,
      jpegQuality: params.jpegQuality,
      tools: ctx.tools,
      workDir: ctx.workDir
    });
    if (quality !== "original" && optimized.optimized) {
      await ctx.cache.putFile("pages", cacheKey, optimized.bytes);
    }
    return { bytes: optimized.bytes, mime: optimized.mime };
  });
}
var folderAdapter = {
  format: "folder",
  async listPages(chapter, ctx) {
    const files = await listFolderImageFiles(chapter);
    const sig = files.map((f) => `${f.name}:${f.size}:${Math.round(f.mtimeMs)}`).join("|");
    const cached = await ctx.store.getCachedChapterPages(chapter.id, sig);
    if (cached && cached.length === files.length) return cached;
    const pages = [];
    for (let i = 0; i < files.length; i += 1) {
      const f = files[i];
      const dims = await probeImageFile(f.fullPath).catch(() => null);
      pages.push({
        index: i,
        name: f.name,
        mime: dims?.mime ?? mimeFromExtension(f.name),
        size: f.size,
        width: dims?.width ?? null,
        height: dims?.height ?? null
      });
    }
    await ctx.store.setCachedChapterPages(chapter.id, sig, pages);
    return pages;
  },
  async readRawPage(chapter, pageIndex) {
    const files = await listFolderImageFiles(chapter);
    const file = files[pageIndex];
    if (!file) throw new MangaError("NOT_FOUND", 404, `\u9875\u7801\u8D8A\u754C\uFF1A${pageIndex}`);
    if (file.size > MAX_ZIP_ENTRY_BYTES) {
      throw new MangaError("PAGE_TOO_LARGE", 413, "\u5355\u9875\u56FE\u7247\u8D85\u8FC7\u5927\u5C0F\u4E0A\u9650\uFF0832 MiB\uFF09");
    }
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, file.fullPath);
    const bytes = await readFile4(safeFile);
    const mime = detectImageMime(bytes) ?? mimeFromExtension(file.name);
    if (!mime.startsWith("image/")) {
      throw new MangaError("INVALID_IMAGE", 422, "\u76EE\u6807\u6587\u4EF6\u4E0D\u662F\u6709\u6548\u7684\u56FE\u7247\u683C\u5F0F");
    }
    return { bytes, mime };
  },
  async readPage(chapter, pageIndex, quality, ctx) {
    const files = await listFolderImageFiles(chapter);
    const file = files[pageIndex];
    if (!file) throw new MangaError("NOT_FOUND", 404, `\u9875\u7801\u8D8A\u754C\uFF1A${pageIndex}`);
    return serveOptimizedOrCached(
      ["folder", file.fullPath, file.size, Math.round(file.mtimeMs), quality],
      quality,
      ctx,
      () => folderAdapter.readRawPage(chapter, pageIndex, ctx)
    );
  }
};
var cbzAdapter = {
  format: "cbz",
  async listPages(chapter, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readZipCatalog(safeFile);
    if (catalog.entries.length === 0 && catalog.encryptedCount > 0) {
      throw new MangaError("ARCHIVE_ENCRYPTED", 422, "\u8BE5 CBZ/ZIP \u4E3A\u52A0\u5BC6\u538B\u7F29\u5305\uFF0C\u6682\u4E0D\u652F\u6301\u8BFB\u53D6");
    }
    const cached = await ctx.store.getCachedChapterPages(chapter.id, catalog.signature);
    if (cached && cached.length === catalog.entries.length) return cached;
    const pages = [];
    for (let i = 0; i < catalog.entries.length; i += 1) {
      const entry = catalog.entries[i];
      const dims = i < 120 ? await probeZipEntryDimensions(safeFile, entry) : null;
      pages.push({
        index: i,
        name: entry.name,
        mime: dims?.mime ?? entry.mime,
        size: entry.uncompressedSize,
        width: dims?.width ?? null,
        height: dims?.height ?? null
      });
    }
    await ctx.store.setCachedChapterPages(chapter.id, catalog.signature, pages);
    return pages;
  },
  async readRawPage(chapter, pageIndex) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readZipCatalog(safeFile);
    const entry = catalog.entries[pageIndex];
    if (!entry) throw new MangaError("NOT_FOUND", 404, `\u9875\u7801\u8D8A\u754C\uFF1A${pageIndex}`);
    const bytes = await extractZipEntry(safeFile, entry);
    const mime = detectImageMime(bytes) ?? entry.mime;
    if (!mime.startsWith("image/")) {
      throw new MangaError("INVALID_IMAGE", 422, "\u538B\u7F29\u5305\u6761\u76EE\u4E0D\u662F\u6709\u6548\u7684\u56FE\u7247\u683C\u5F0F");
    }
    return { bytes, mime };
  },
  async readPage(chapter, pageIndex, quality, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readZipCatalog(safeFile);
    const entry = catalog.entries[pageIndex];
    if (!entry) throw new MangaError("NOT_FOUND", 404, `\u9875\u7801\u8D8A\u754C\uFF1A${pageIndex}`);
    return serveOptimizedOrCached(
      ["cbz", safeFile, catalog.signature, pageIndex, quality],
      quality,
      ctx,
      () => cbzAdapter.readRawPage(chapter, pageIndex, ctx)
    );
  }
};
var cbrAdapter = {
  format: "cbr",
  async listPages(chapter, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readCbrCatalog(safeFile);
    if (catalog.entries.length === 0 && catalog.encryptedCount > 0) {
      throw new MangaError("ARCHIVE_ENCRYPTED", 422, "\u8BE5 CBR/RAR \u4E3A\u52A0\u5BC6\u538B\u7F29\u5305\uFF0C\u6682\u4E0D\u652F\u6301\u8BFB\u53D6");
    }
    const cached = await ctx.store.getCachedChapterPages(chapter.id, catalog.signature);
    if (cached && cached.length === catalog.entries.length) return cached;
    const pages = [];
    for (let i = 0; i < catalog.entries.length; i += 1) {
      const entry = catalog.entries[i];
      const dims = !catalog.isSolid && i < 60 ? await probeCbrPageDimensions(safeFile, catalog, i, ctx.cache) : null;
      pages.push({
        index: i,
        name: entry.name,
        mime: dims?.mime ?? entry.mime,
        size: entry.size,
        width: dims?.width ?? null,
        height: dims?.height ?? null
      });
    }
    await ctx.store.setCachedChapterPages(chapter.id, catalog.signature, pages);
    return pages;
  },
  async readRawPage(chapter, pageIndex, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readCbrCatalog(safeFile);
    const entry = catalog.entries[pageIndex];
    if (!entry) throw new MangaError("NOT_FOUND", 404, `\u9875\u7801\u8D8A\u754C\uFF1A${pageIndex}`);
    const bytes = await readCbrPageBytes(safeFile, catalog, pageIndex, ctx.cache);
    const mime = detectImageMime(bytes) ?? entry.mime;
    if (!mime.startsWith("image/")) {
      throw new MangaError("INVALID_IMAGE", 422, "CBR \u6761\u76EE\u4E0D\u662F\u6709\u6548\u7684\u56FE\u7247\u683C\u5F0F");
    }
    return { bytes, mime };
  },
  async readPage(chapter, pageIndex, quality, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readCbrCatalog(safeFile);
    if (!catalog.entries[pageIndex]) {
      throw new MangaError("NOT_FOUND", 404, `\u9875\u7801\u8D8A\u754C\uFF1A${pageIndex}`);
    }
    return serveOptimizedOrCached(
      ["cbr", safeFile, catalog.signature, pageIndex, quality],
      quality,
      ctx,
      () => cbrAdapter.readRawPage(chapter, pageIndex, ctx)
    );
  }
};
var pdfAdapter = {
  format: "pdf",
  async listPages(chapter, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readPdfCatalog(safeFile, ctx.tools);
    const cached = await ctx.store.getCachedChapterPages(chapter.id, catalog.signature);
    if (cached && cached.length === catalog.pageCount) return cached;
    const mime = ctx.tools.cwebp ? "image/webp" : "image/jpeg";
    const pages = catalog.pages.map((p) => ({
      index: p.index,
      name: `Page ${p.index + 1}`,
      mime,
      size: null,
      width: p.width,
      height: p.height
    }));
    await ctx.store.setCachedChapterPages(chapter.id, catalog.signature, pages);
    return pages;
  },
  async readRawPage(chapter, pageIndex, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readPdfCatalog(safeFile, ctx.tools);
    if (pageIndex < 0 || pageIndex >= catalog.pageCount) {
      throw new MangaError("NOT_FOUND", 404, `PDF \u9875\u7801\u8D8A\u754C\uFF1A${pageIndex}`);
    }
    const bytes = await renderPdfPage(safeFile, pageIndex, {
      quality: "original",
      tools: ctx.tools,
      workDir: ctx.workDir
    });
    return { bytes, mime: "image/jpeg" };
  },
  async readPage(chapter, pageIndex, quality, ctx) {
    const safeFile = await assertCanonicalInsideRoot(chapter.rootRealPath, chapter.sourcePath);
    const catalog = await readPdfCatalog(safeFile, ctx.tools);
    if (pageIndex < 0 || pageIndex >= catalog.pageCount) {
      throw new MangaError("NOT_FOUND", 404, `PDF \u9875\u7801\u8D8A\u754C\uFF1A${pageIndex}`);
    }
    const cacheKey = ctx.cache.hashKey(["pdf", safeFile, catalog.signature, pageIndex, quality]);
    const cached = await ctx.cache.getFile("pages", cacheKey);
    if (cached) {
      return { bytes: cached, mime: detectImageMime(cached) ?? "image/jpeg" };
    }
    return dedupePageWork(cacheKey, async () => {
      const jpeg = await renderPdfPage(safeFile, pageIndex, {
        quality,
        tools: ctx.tools,
        workDir: ctx.workDir
      });
      const params = qualityPresetParams(quality);
      if (ctx.tools.cwebp && quality !== "original") {
        const optimized = await optimizeImageBytes(jpeg, {
          targetMaxWidth: null,
          webpQuality: params.webpQuality,
          jpegQuality: params.jpegQuality,
          tools: ctx.tools,
          workDir: ctx.workDir,
          forceReencode: true
        });
        await ctx.cache.putFile("pages", cacheKey, optimized.bytes);
        return { bytes: optimized.bytes, mime: optimized.mime };
      }
      await ctx.cache.putFile("pages", cacheKey, jpeg);
      return { bytes: jpeg, mime: "image/jpeg" };
    });
  }
};
var adapters = /* @__PURE__ */ new Map([
  ["folder", folderAdapter],
  ["cbz", cbzAdapter],
  ["cbr", cbrAdapter],
  ["pdf", pdfAdapter]
]);
function getFormatAdapter(format) {
  const adapter = adapters.get(format);
  if (!adapter) {
    throw new MangaError("UNSUPPORTED_FORMAT", 422, `\u6682\u4E0D\u652F\u6301\u7684\u683C\u5F0F\uFF1A${format}`);
  }
  return adapter;
}
async function readBookCover(book, width, ctx) {
  const clampedWidth = Math.max(120, Math.min(720, Math.round(width || 360)));
  const cacheKey = ctx.cache.hashKey(["cover", book.id, book.coverSignature, clampedWidth]);
  const cached = await ctx.cache.getFile("thumbs", cacheKey);
  if (cached) {
    return { bytes: cached, mime: detectImageMime(cached) ?? "image/jpeg" };
  }
  return dedupePageWork(`cover:${cacheKey}`, async () => {
    let raw;
    if (book.coverFilePath) {
      const safeCover = await assertCanonicalInsideRoot(book.rootRealPath, book.coverFilePath);
      const bytes = await readFile4(safeCover);
      const mime = detectImageMime(bytes) ?? mimeFromExtension(safeCover);
      raw = { bytes, mime };
    } else {
      const firstChapter = book.chapters[0];
      if (!firstChapter) {
        throw new MangaError("NOT_FOUND", 404, "\u8BE5\u6F2B\u753B\u6682\u65E0\u53EF\u7528\u5C01\u9762");
      }
      if (firstChapter.format === "pdf") {
        const safePdf = await assertCanonicalInsideRoot(
          firstChapter.rootRealPath,
          firstChapter.sourcePath
        );
        const bytes = await renderPdfPage(safePdf, 0, {
          targetWidth: clampedWidth,
          jpegQuality: 78,
          tools: ctx.tools,
          workDir: ctx.workDir
        });
        raw = { bytes, mime: "image/jpeg" };
      } else {
        const adapter = getFormatAdapter(firstChapter.format);
        raw = await adapter.readRawPage(firstChapter, 0, ctx);
      }
    }
    const optimized = await optimizeImageBytes(raw.bytes, {
      targetMaxWidth: clampedWidth,
      webpQuality: 75,
      jpegQuality: 78,
      tools: ctx.tools,
      workDir: ctx.workDir,
      forceReencode: true
    });
    await ctx.cache.putFile("thumbs", cacheKey, optimized.bytes);
    return { bytes: optimized.bytes, mime: optimized.mime };
  });
}
async function browseDirectory(rawPath, homeDir = os2.homedir()) {
  const target = rawPath?.trim() ? expandHomePath(rawPath, homeDir) : path6.resolve(homeDir);
  let real;
  try {
    real = await realpath2(target);
    const info = await stat5(real);
    if (!info.isDirectory()) {
      throw new MangaError("NOT_A_DIRECTORY", 400, `\u6307\u5B9A\u8DEF\u5F84\u4E0D\u662F\u76EE\u5F55\uFF1A${real}`);
    }
  } catch (err) {
    if (err instanceof MangaError) throw err;
    throw new MangaError("NOT_FOUND", 404, `\u76EE\u5F55\u4E0D\u5B58\u5728\u6216\u65E0\u6743\u9650\uFF1A${target}`);
  }
  let entries;
  try {
    entries = await readdir(real, { withFileTypes: true });
  } catch {
    throw new MangaError("FORBIDDEN", 403, `\u65E0\u6CD5\u5217\u51FA\u76EE\u5F55\uFF1A${real}`);
  }
  const dirs = [];
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const full = path6.join(real, entry.name);
    let isDir = entry.isDirectory();
    if (!isDir && entry.isSymbolicLink()) {
      try {
        isDir = (await stat5(full)).isDirectory();
      } catch {
        isDir = false;
      }
    }
    if (!isDir) continue;
    let readable = true;
    let pdfCount = 0;
    let archiveCount = 0;
    let subDirCount = 0;
    try {
      await access4(full, fsConstants3.R_OK);
      const children = await readdir(full, { withFileTypes: true }).catch(() => []);
      for (const ch of children) {
        if (ch.name.startsWith(".")) continue;
        if (ch.isDirectory()) {
          subDirCount += 1;
        } else {
          const ext = extLower(ch.name);
          if (PDF_EXTENSIONS.has(ext)) pdfCount += 1;
          else if (ARCHIVE_EXTENSIONS.has(ext)) archiveCount += 1;
        }
      }
    } catch {
      readable = false;
    }
    dirs.push({
      name: entry.name,
      path: full,
      readable,
      pdfCount,
      archiveCount,
      subDirCount
    });
  }
  dirs.sort((a, b) => compareNatural(a.name, b.name));
  const parsedParent = path6.dirname(real);
  const parentPath = parsedParent !== real ? parsedParent : null;
  return {
    currentPath: real,
    parentPath,
    dirs: dirs.slice(0, 500)
  };
}

// src/core/cache-manager.ts
import { createHash, randomBytes as randomBytes3 } from "node:crypto";
import {
  mkdir as mkdir3,
  readdir as readdir2,
  readFile as readFile5,
  rename,
  rm as rm3,
  stat as stat6,
  utimes,
  writeFile as writeFile3
} from "node:fs/promises";
import path7 from "node:path";
var DEFAULT_CACHE_LIMITS = {
  thumbs: 128 * 1024 * 1024,
  pages: 512 * 1024 * 1024,
  cbr: 1024 * 1024 * 1024
};
var CacheManager = class {
  baseDir;
  limits;
  pruneTimers = /* @__PURE__ */ new Map();
  constructor(dataDir, limits = {}) {
    this.baseDir = path7.join(dataDir, "cache");
    this.limits = {
      thumbs: limits.thumbs ?? DEFAULT_CACHE_LIMITS.thumbs,
      pages: limits.pages ?? DEFAULT_CACHE_LIMITS.pages,
      cbr: limits.cbr ?? DEFAULT_CACHE_LIMITS.cbr
    };
  }
  partitionDir(partition) {
    return path7.join(this.baseDir, partition);
  }
  async ensurePartition(partition) {
    const dir = this.partitionDir(partition);
    await mkdir3(dir, { recursive: true, mode: 448 });
    return dir;
  }
  hashKey(parts) {
    const hash = createHash("sha256");
    for (const part of parts) {
      hash.update(String(part));
      hash.update("\0");
    }
    return hash.digest("hex").slice(0, 32);
  }
  async getFile(partition, key) {
    const filePath = path7.join(this.partitionDir(partition), `${key}.bin`);
    try {
      const data = await readFile5(filePath);
      const now = /* @__PURE__ */ new Date();
      void utimes(filePath, now, now).catch(() => void 0);
      return data;
    } catch {
      return null;
    }
  }
  async putFile(partition, key, bytes) {
    const dir = await this.ensurePartition(partition);
    const target = path7.join(dir, `${key}.bin`);
    const tmp = path7.join(dir, `.tmp-${key}-${randomBytes3(4).toString("hex")}`);
    try {
      await writeFile3(tmp, bytes, { mode: 384 });
      await rename(tmp, target);
      this.schedulePrune(partition);
    } catch {
      await rm3(tmp, { force: true }).catch(() => void 0);
    }
  }
  async getCbrDir(key) {
    const parent = await this.ensurePartition("cbr");
    const dir = path7.join(parent, key);
    await mkdir3(dir, { recursive: true, mode: 448 });
    const now = /* @__PURE__ */ new Date();
    void utimes(dir, now, now).catch(() => void 0);
    return dir;
  }
  schedulePrune(partition) {
    if (this.pruneTimers.has(partition)) return;
    const timer = setTimeout(() => {
      this.pruneTimers.delete(partition);
      void this.prunePartition(partition).catch(() => void 0);
    }, 1500);
    timer.unref?.();
    this.pruneTimers.set(partition, timer);
  }
  async measureEntry(fullPath) {
    let info;
    try {
      info = await stat6(fullPath);
    } catch {
      return 0;
    }
    if (!info.isDirectory()) return info.size;
    let total = 0;
    let children;
    try {
      children = await readdir2(fullPath);
    } catch {
      return 0;
    }
    for (const child of children) {
      total += await this.measureEntry(path7.join(fullPath, child));
    }
    return total;
  }
  async listTopEntries(partition) {
    const dir = this.partitionDir(partition);
    let names;
    try {
      names = await readdir2(dir);
    } catch {
      return [];
    }
    const entries = [];
    for (const name of names) {
      if (name.startsWith(".tmp-")) continue;
      const fullPath = path7.join(dir, name);
      try {
        const info = await stat6(fullPath);
        const size = info.isDirectory() ? await this.measureEntry(fullPath) : info.size;
        entries.push({
          fullPath,
          size,
          mtimeMs: Math.max(info.mtimeMs, info.atimeMs),
          isDir: info.isDirectory()
        });
      } catch {
      }
    }
    return entries;
  }
  async prunePartition(partition) {
    const limit = this.limits[partition];
    const entries = await this.listTopEntries(partition);
    let total = entries.reduce((sum, item) => sum + item.size, 0);
    if (total <= limit) return total;
    entries.sort((a, b) => a.mtimeMs - b.mtimeMs);
    const target = Math.floor(limit * 0.8);
    for (const entry of entries) {
      if (total <= target) break;
      await rm3(entry.fullPath, { recursive: entry.isDir, force: true }).catch(() => void 0);
      total -= entry.size;
    }
    return Math.max(0, total);
  }
  async getStats() {
    const [thumbs, pages, cbr] = await Promise.all([
      this.listTopEntries("thumbs"),
      this.listTopEntries("pages"),
      this.listTopEntries("cbr")
    ]);
    const thumbsBytes = thumbs.reduce((s, e) => s + e.size, 0);
    const pagesBytes = pages.reduce((s, e) => s + e.size, 0);
    const cbrBytes = cbr.reduce((s, e) => s + e.size, 0);
    return {
      thumbsBytes,
      pagesBytes,
      cbrBytes,
      totalBytes: thumbsBytes + pagesBytes + cbrBytes
    };
  }
  async clear(scope = "all") {
    const partitions = scope === "all" ? ["thumbs", "pages", "cbr"] : [scope];
    for (const partition of partitions) {
      const timer = this.pruneTimers.get(partition);
      if (timer) {
        clearTimeout(timer);
        this.pruneTimers.delete(partition);
      }
      await rm3(this.partitionDir(partition), { recursive: true, force: true }).catch(() => void 0);
    }
    return this.getStats();
  }
  dispose() {
    for (const timer of this.pruneTimers.values()) {
      clearTimeout(timer);
    }
    this.pruneTimers.clear();
  }
};

// src/core/scanner.ts
import { createHash as createHash2 } from "node:crypto";
import { lstat as lstat2, open as open3, readdir as readdir3, realpath as realpath3, stat as stat7 } from "node:fs/promises";
import path8 from "node:path";
var MAX_SCAN_DEPTH = 8;
function stableId(parts) {
  const hash = createHash2("sha256");
  for (const part of parts) {
    hash.update(part);
    hash.update("\0");
  }
  return hash.digest("hex").slice(0, 16);
}
function stripExt(name) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}
function joinRel(parentRel, name) {
  return parentRel ? `${parentRel}/${name}` : name;
}
function parentRelOf(relPath) {
  const idx = relPath.lastIndexOf("/");
  return idx > 0 ? relPath.slice(0, idx) : "";
}
function formatFromFilename(name) {
  const ext = extLower(name);
  if (ext === ".cbz" || ext === ".zip") return "cbz";
  if (ext === ".cbr" || ext === ".rar") return "cbr";
  if (ext === ".pdf") return "pdf";
  return null;
}
function isCoverFilename(name) {
  const base = stripExt(name).toLowerCase();
  return (base === "cover" || base === "folder" || base === "poster") && isImageFilename(name);
}
function isSupportedFile(name) {
  const ext = extLower(name);
  return ARCHIVE_EXTENSIONS.has(ext) || PDF_EXTENSIONS.has(ext);
}
async function hasPdfMagicHeader(filePath, size) {
  if (size < 64) return false;
  let handle;
  try {
    handle = await open3(filePath, "r");
    const buf = Buffer.allocUnsafe(5);
    const { bytesRead } = await handle.read(buf, 0, 5, 0);
    return bytesRead === 5 && buf[0] === 37 && // %
    buf[1] === 80 && // P
    buf[2] === 68 && // D
    buf[3] === 70 && // F
    buf[4] === 45;
  } catch {
    return false;
  } finally {
    await handle?.close().catch(() => void 0);
  }
}
async function inspectDir(dirPath, rootRealPath, visitedInodes) {
  const result = {
    directImages: [],
    directFiles: [],
    subDirs: [],
    unsupportedCount: 0
  };
  let entries;
  try {
    entries = await readdir3(dirPath, { withFileTypes: true });
  } catch {
    return result;
  }
  for (const entry of entries) {
    if (isIgnoredEntryName(entry.name)) continue;
    const candidate = path8.join(dirPath, entry.name);
    let realTarget;
    let info;
    try {
      const linfo = await lstat2(candidate);
      if (linfo.isSymbolicLink()) {
        realTarget = await realpath3(candidate);
        if (!isPathInside(rootRealPath, realTarget)) {
          continue;
        }
        info = await stat7(realTarget);
      } else {
        realTarget = candidate;
        info = linfo;
      }
    } catch {
      continue;
    }
    if (info.isDirectory()) {
      const inodeKey = `${info.dev}:${info.ino}`;
      if (visitedInodes.has(inodeKey)) continue;
      visitedInodes.add(inodeKey);
      result.subDirs.push({
        name: entry.name,
        fullPath: candidate,
        realPath: realTarget,
        mtimeMs: info.mtimeMs
      });
    } else if (info.isFile()) {
      if (isImageFilename(entry.name)) {
        result.directImages.push({
          name: entry.name,
          fullPath: realTarget,
          mtimeMs: info.mtimeMs,
          size: info.size
        });
      } else if (isSupportedFile(entry.name)) {
        const format = formatFromFilename(entry.name);
        if (format) {
          result.directFiles.push({
            name: entry.name,
            fullPath: realTarget,
            format,
            mtimeMs: info.mtimeMs,
            size: info.size
          });
        }
      } else if (UNSUPPORTED_BOOK_EXTENSIONS.has(extLower(entry.name))) {
        result.unsupportedCount += 1;
      } else if (extLower(entry.name) === "" && await hasPdfMagicHeader(realTarget, info.size)) {
        result.directFiles.push({
          name: entry.name,
          fullPath: realTarget,
          format: "pdf",
          mtimeMs: info.mtimeMs,
          size: info.size
        });
      }
    }
  }
  result.directImages.sort((a, b) => compareNatural(a.name, b.name));
  result.directFiles.sort((a, b) => compareNatural(a.name, b.name));
  result.subDirs.sort((a, b) => compareNatural(a.name, b.name));
  return result;
}
function buildStandaloneFileBook(root, rootRealPath, parentRel, file) {
  const relPath = joinRel(parentRel, file.name);
  const bookId = stableId([root.id, relPath]);
  const chapterId = stableId([bookId, relPath]);
  const title = stripExt(file.name);
  return {
    id: bookId,
    rootId: root.id,
    rootLabel: root.label,
    rootRealPath,
    kind: "comic",
    title,
    relativePath: relPath,
    folderPath: parentRel,
    sourcePath: file.fullPath,
    formats: [file.format],
    chapters: [
      {
        id: chapterId,
        bookId,
        rootId: root.id,
        rootRealPath,
        title,
        relativePath: relPath,
        sourcePath: file.fullPath,
        format: file.format,
        contentKind: "pages",
        pageCount: null,
        sizeBytes: file.size,
        mtimeMs: file.mtimeMs,
        index: 0
      }
    ],
    updatedAt: Math.round(file.mtimeMs),
    coverFilePath: null,
    coverSignature: `${file.size}:${Math.round(file.mtimeMs)}`
  };
}
function buildLeafFolderBook(root, rootRealPath, leaf) {
  const bookId = stableId([root.id, leaf.relPath]);
  const chapterId = stableId([bookId, leaf.relPath]);
  return {
    id: bookId,
    rootId: root.id,
    rootLabel: root.label,
    rootRealPath,
    kind: "comic",
    title: leaf.name,
    relativePath: leaf.relPath,
    folderPath: parentRelOf(leaf.relPath),
    sourcePath: leaf.realPath,
    formats: ["folder"],
    chapters: [
      {
        id: chapterId,
        bookId,
        rootId: root.id,
        rootRealPath,
        title: leaf.name,
        relativePath: leaf.relPath,
        sourcePath: leaf.realPath,
        format: "folder",
        contentKind: "pages",
        pageCount: leaf.images.length,
        sizeBytes: leaf.totalSize,
        mtimeMs: leaf.mtimeMs,
        index: 0,
        coverImagePath: leaf.cover?.fullPath
      }
    ],
    updatedAt: Math.round(leaf.mtimeMs),
    coverFilePath: leaf.cover?.fullPath ?? null,
    coverSignature: leaf.cover ? `${leaf.cover.size}:${Math.round(leaf.cover.mtimeMs)}` : "0"
  };
}
async function scanSingleRoot(root) {
  const warnings = [];
  let unsupportedCount = 0;
  let rootRealPath;
  try {
    rootRealPath = await realpath3(root.path);
    const rootInfo = await stat7(rootRealPath);
    if (!rootInfo.isDirectory()) {
      warnings.push({
        rootId: root.id,
        path: root.path,
        code: "NOT_A_DIRECTORY",
        message: `\u8DEF\u5F84\u4E0D\u662F\u76EE\u5F55\uFF1A${root.path}`
      });
      return { books: [], warnings, unsupportedCount };
    }
  } catch {
    warnings.push({
      rootId: root.id,
      path: root.path,
      code: "ROOT_UNAVAILABLE",
      message: `\u65E0\u6CD5\u8BBF\u95EE\u76EE\u5F55\uFF08\u53EF\u80FD\u5DF2\u65AD\u5F00\u6216\u65E0\u6743\u9650\uFF09\uFF1A${root.path}`
    });
    return { books: [], warnings, unsupportedCount };
  }
  const rootStat = await stat7(rootRealPath);
  const visitedInodes = /* @__PURE__ */ new Set([`${rootStat.dev}:${rootStat.ino}`]);
  const walkDir = async (dirRealPath, dirName, relPath, dirMtimeMs, depth) => {
    const inspected = await inspectDir(dirRealPath, rootRealPath, visitedInodes);
    unsupportedCount += inspected.unsupportedCount;
    const leafChildren = [];
    const childBooks = [];
    if (depth < MAX_SCAN_DEPTH) {
      for (const sub of inspected.subDirs) {
        const subRel = joinRel(relPath, sub.name);
        const child = await walkDir(sub.realPath, sub.name, subRel, sub.mtimeMs, depth + 1);
        if (child.kind === "leaf-images") {
          leafChildren.push(child);
        } else if (child.kind === "books") {
          childBooks.push(...child.books);
        }
      }
    }
    const explicitCover = inspected.directImages.find((img) => isCoverFilename(img.name)) ?? null;
    if (depth === 0) {
      const books2 = [];
      if (inspected.directImages.length > 0 && inspected.directFiles.length === 0 && leafChildren.length === 0 && childBooks.length === 0) {
        const cover = explicitCover ?? inspected.directImages[0] ?? null;
        const maxMtime = Math.max(...inspected.directImages.map((i) => i.mtimeMs), dirMtimeMs);
        const totalSize = inspected.directImages.reduce((sum, i) => sum + i.size, 0);
        const bookId2 = stableId([root.id, "."]);
        const chapterId = stableId([bookId2, "."]);
        books2.push({
          id: bookId2,
          rootId: root.id,
          rootLabel: root.label,
          rootRealPath,
          kind: "comic",
          title: root.label || path8.basename(rootRealPath),
          relativePath: ".",
          folderPath: "",
          sourcePath: rootRealPath,
          formats: ["folder"],
          chapters: [
            {
              id: chapterId,
              bookId: bookId2,
              rootId: root.id,
              rootRealPath,
              title: root.label || path8.basename(rootRealPath),
              relativePath: ".",
              sourcePath: rootRealPath,
              format: "folder",
              contentKind: "pages",
              pageCount: inspected.directImages.length,
              sizeBytes: totalSize,
              mtimeMs: maxMtime,
              index: 0,
              coverImagePath: cover?.fullPath
            }
          ],
          updatedAt: Math.round(maxMtime),
          coverFilePath: cover?.fullPath ?? null,
          coverSignature: cover ? `${cover.size}:${Math.round(cover.mtimeMs)}` : "0"
        });
        return { kind: "books", books: books2 };
      }
      for (const file of inspected.directFiles) {
        books2.push(buildStandaloneFileBook(root, rootRealPath, "", file));
      }
      for (const leaf of leafChildren) {
        books2.push(buildLeafFolderBook(root, rootRealPath, leaf));
      }
      books2.push(...childBooks);
      return books2.length > 0 ? { kind: "books", books: books2 } : { kind: "empty" };
    }
    if (inspected.directImages.length > 0 && inspected.directFiles.length === 0 && leafChildren.length === 0 && childBooks.length === 0) {
      const cover = explicitCover ?? inspected.directImages[0] ?? null;
      const maxMtime = Math.max(...inspected.directImages.map((i) => i.mtimeMs), dirMtimeMs);
      const totalSize = inspected.directImages.reduce((sum, i) => sum + i.size, 0);
      return {
        kind: "leaf-images",
        name: dirName,
        relPath,
        realPath: dirRealPath,
        images: inspected.directImages,
        cover,
        mtimeMs: maxMtime,
        totalSize
      };
    }
    if (childBooks.length > 0) {
      const books2 = [...childBooks];
      for (const file of inspected.directFiles) {
        books2.push(buildStandaloneFileBook(root, rootRealPath, relPath, file));
      }
      for (const leaf of leafChildren) {
        books2.push(buildLeafFolderBook(root, rootRealPath, leaf));
      }
      const looseImages = inspected.directImages.filter((img) => !isCoverFilename(img.name));
      if (looseImages.length > 0) {
        const cover = explicitCover ?? looseImages[0] ?? null;
        const maxMtime = Math.max(...looseImages.map((i) => i.mtimeMs), dirMtimeMs);
        const totalSize = looseImages.reduce((sum, i) => sum + i.size, 0);
        books2.push(
          buildLeafFolderBook(root, rootRealPath, {
            kind: "leaf-images",
            name: dirName,
            relPath,
            realPath: dirRealPath,
            images: looseImages,
            cover,
            mtimeMs: maxMtime,
            totalSize
          })
        );
      }
      return { kind: "books", books: books2 };
    }
    if (inspected.directFiles.length === 0 && leafChildren.length === 0) {
      return { kind: "empty" };
    }
    const bookId = stableId([root.id, relPath]);
    const chapters = [];
    const formats = /* @__PURE__ */ new Set();
    for (const file of inspected.directFiles) {
      const chRel = joinRel(relPath, file.name);
      formats.add(file.format);
      chapters.push({
        id: stableId([bookId, chRel]),
        bookId,
        rootId: root.id,
        rootRealPath,
        title: stripExt(file.name),
        relativePath: chRel,
        sourcePath: file.fullPath,
        format: file.format,
        contentKind: "pages",
        pageCount: null,
        sizeBytes: file.size,
        mtimeMs: file.mtimeMs,
        index: 0
      });
    }
    for (const leaf of leafChildren) {
      formats.add("folder");
      chapters.push({
        id: stableId([bookId, leaf.relPath]),
        bookId,
        rootId: root.id,
        rootRealPath,
        title: leaf.name,
        relativePath: leaf.relPath,
        sourcePath: leaf.realPath,
        format: "folder",
        contentKind: "pages",
        pageCount: leaf.images.length,
        sizeBytes: leaf.totalSize,
        mtimeMs: leaf.mtimeMs,
        index: 0,
        coverImagePath: leaf.cover?.fullPath
      });
    }
    const contentImages = inspected.directImages.filter((img) => !isCoverFilename(img.name));
    if (contentImages.length > 0) {
      const maxMtime = Math.max(...contentImages.map((i) => i.mtimeMs), dirMtimeMs);
      const totalSize = contentImages.reduce((sum, i) => sum + i.size, 0);
      formats.add("folder");
      chapters.push({
        id: stableId([bookId, relPath]),
        bookId,
        rootId: root.id,
        rootRealPath,
        title: `${dirName} (\u6563\u9875)`,
        relativePath: relPath,
        sourcePath: dirRealPath,
        format: "folder",
        contentKind: "pages",
        pageCount: contentImages.length,
        sizeBytes: totalSize,
        mtimeMs: maxMtime,
        index: 0,
        coverImagePath: contentImages[0]?.fullPath
      });
    }
    chapters.sort((a, b) => compareNatural(a.relativePath, b.relativePath));
    chapters.forEach((chapter, idx) => {
      chapter.index = idx;
    });
    const latestMtime = Math.max(...chapters.map((c) => c.mtimeMs), dirMtimeMs);
    const firstChapter = chapters[0];
    const coverFilePath = explicitCover?.fullPath ?? firstChapter.coverImagePath ?? null;
    const coverSig = explicitCover ? `${explicitCover.size}:${Math.round(explicitCover.mtimeMs)}` : `${firstChapter.sizeBytes}:${Math.round(firstChapter.mtimeMs)}`;
    return {
      kind: "books",
      books: [
        {
          id: bookId,
          rootId: root.id,
          rootLabel: root.label,
          rootRealPath,
          kind: "comic",
          title: dirName,
          relativePath: relPath,
          folderPath: parentRelOf(relPath),
          sourcePath: dirRealPath,
          formats: [...formats],
          chapters,
          updatedAt: Math.round(latestMtime),
          coverFilePath,
          coverSignature: coverSig
        }
      ]
    };
  };
  const rootRes = await walkDir(rootRealPath, root.label || path8.basename(rootRealPath), "", rootStat.mtimeMs, 0);
  const books = rootRes.kind === "books" ? rootRes.books : [];
  return { books, warnings, unsupportedCount };
}
function buildSubdirectories(books) {
  const map = /* @__PURE__ */ new Map();
  const bump = (book, dirPath) => {
    const key = `${book.rootId}:${dirPath}`;
    let entry = map.get(key);
    if (!entry) {
      entry = {
        key,
        rootId: book.rootId,
        rootLabel: book.rootLabel,
        path: dirPath,
        bookCount: 0,
        pdfCount: 0
      };
      map.set(key, entry);
    }
    entry.bookCount += 1;
    if (book.formats.includes("pdf")) {
      entry.pdfCount += 1;
    }
  };
  for (const book of books) {
    bump(book, "");
    if (!book.folderPath) continue;
    const segments = book.folderPath.split("/").filter(Boolean);
    let prefix = "";
    for (const seg of segments) {
      prefix = prefix ? `${prefix}/${seg}` : seg;
      bump(book, prefix);
    }
  }
  return [...map.values()].sort((a, b) => {
    const rootCmp = compareNatural(a.rootLabel, b.rootLabel);
    if (rootCmp !== 0) return rootCmp;
    return compareNatural(a.path, b.path);
  });
}
async function previewDirectoryBooks(canonicalPath, label, excludedRelativePaths = [], rootId) {
  const tempRoot = {
    id: rootId ?? "preview",
    path: canonicalPath,
    label,
    addedAt: Date.now()
  };
  const partial = await scanSingleRoot(tempRoot);
  const excludedSet = new Set(excludedRelativePaths);
  const books = partial.books.sort((a, b) => compareNatural(a.relativePath, b.relativePath)).map((b) => ({
    relativePath: b.relativePath,
    title: b.title,
    folderPath: b.folderPath,
    formats: b.formats,
    chapterCount: b.chapters.length,
    chapterTitles: b.chapters.slice(0, 50).map((c) => c.title),
    included: !excludedSet.has(b.relativePath)
  }));
  return {
    ...rootId ? { rootId } : {},
    path: canonicalPath,
    label,
    books,
    unsupportedCount: partial.unsupportedCount,
    warnings: partial.warnings
  };
}
async function scanLibraryRoots(roots) {
  const books = [];
  const warnings = [];
  const excludedCounts = {};
  let unsupportedCount = 0;
  for (const root of roots) {
    const partial = await scanSingleRoot(root);
    const excludedSet = new Set(root.excludedRelativePaths ?? []);
    let hiddenCount = 0;
    for (const book of partial.books) {
      if (excludedSet.has(book.relativePath)) {
        hiddenCount += 1;
        continue;
      }
      books.push(book);
    }
    excludedCounts[root.id] = hiddenCount;
    warnings.push(...partial.warnings);
    unsupportedCount += partial.unsupportedCount;
  }
  books.sort((a, b) => compareNatural(a.title, b.title));
  const booksById = /* @__PURE__ */ new Map();
  const chaptersById = /* @__PURE__ */ new Map();
  for (const book of books) {
    booksById.set(book.id, book);
    for (const chapter of book.chapters) {
      chaptersById.set(chapter.id, chapter);
    }
  }
  return {
    books,
    booksById,
    chaptersById,
    subdirectories: buildSubdirectories(books),
    excludedCounts,
    warnings,
    unsupportedCount,
    scannedAt: Date.now()
  };
}

// src/core/store.ts
import { randomBytes as randomBytes4 } from "node:crypto";
import { mkdir as mkdir4, readFile as readFile6, rename as rename2, rm as rm4, writeFile as writeFile4 } from "node:fs/promises";
import os3 from "node:os";
import path9 from "node:path";
function resolveConfigDir(env = process.env, homeDir = os3.homedir()) {
  const override = env.OPENCHAMBER_MANGA_CONFIG_DIR?.trim();
  if (override) return path9.resolve(override);
  return path9.join(homeDir, ".config", "openchamber", "manga");
}
function resolveDataDir(env = process.env, homeDir = os3.homedir()) {
  const fromEnv = env.OPENCHAMBER_SERVICE_DATA_DIR?.trim();
  if (fromEnv) return path9.resolve(fromEnv);
  return resolveConfigDir(env, homeDir);
}
async function atomicWriteJson(filePath, data) {
  const dir = path9.dirname(filePath);
  await mkdir4(dir, { recursive: true, mode: 448 });
  const tmp = path9.join(dir, `.${path9.basename(filePath)}.${randomBytes4(6).toString("hex")}.tmp`);
  try {
    await writeFile4(tmp, `${JSON.stringify(data, null, 2)}
`, { encoding: "utf8", mode: 384 });
    await rename2(tmp, filePath);
  } catch (err) {
    await rm4(tmp, { force: true }).catch(() => void 0);
    throw new MangaError(
      "STORE_WRITE_FAILED",
      500,
      `\u5199\u5165\u6301\u4E45\u5316\u6587\u4EF6\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`
    );
  }
}
async function readStrictJson(filePath, label) {
  let raw;
  try {
    raw = await readFile6(filePath, "utf8");
  } catch (err) {
    if (err?.code === "ENOENT") {
      return null;
    }
    throw new MangaError("STORE_READ_FAILED", 500, `\u65E0\u6CD5\u8BFB\u53D6 ${label} \u914D\u7F6E\u6587\u4EF6`);
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("invalid root object");
    }
    return parsed;
  } catch {
    throw new MangaError(
      "STORE_CORRUPT",
      500,
      `${label} \u914D\u7F6E\u6587\u4EF6\u5DF2\u635F\u574F\uFF08\u5DF2\u4FDD\u7559\u539F\u6587\u4EF6\u672A\u8986\u76D6\uFF09\uFF1A${filePath}`
    );
  }
}
var MangaStore = class {
  dataDir;
  cacheDir;
  legacyDir;
  libraryPath;
  progressPath;
  preferencesPath;
  indexCachePath;
  migrated = false;
  dimCacheLoaded = false;
  dimCache = {};
  dimFlushTimer = null;
  constructor(configDir, options = {}) {
    this.dataDir = configDir;
    this.cacheDir = options.cacheDir ?? configDir;
    this.legacyDir = options.legacyDir && path9.resolve(options.legacyDir) !== path9.resolve(configDir) ? path9.resolve(options.legacyDir) : null;
    this.libraryPath = path9.join(configDir, "library.json");
    this.progressPath = path9.join(configDir, "progress.json");
    this.preferencesPath = path9.join(configDir, "preferences.json");
    this.indexCachePath = path9.join(this.cacheDir, "index-cache.json");
  }
  /**
   * One-time best-effort migration from legacy OPENCHAMBER_SERVICE_DATA_DIR
   * into persistent ~/.config/openchamber/manga/ so updates/reinstalls never lose config.
   */
  async ensureMigrated() {
    if (this.migrated) return;
    this.migrated = true;
    if (!this.legacyDir) return;
    const files = ["library.json", "progress.json", "preferences.json"];
    for (const filename of files) {
      const dest = path9.join(this.dataDir, filename);
      const src = path9.join(this.legacyDir, filename);
      try {
        await readFile6(dest, "utf8");
        continue;
      } catch (err) {
        if (err?.code !== "ENOENT") continue;
      }
      try {
        const raw = await readFile6(src, "utf8");
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          await atomicWriteJson(dest, parsed);
        }
      } catch {
      }
    }
  }
  async readRoots() {
    await this.ensureMigrated();
    const parsed = await readStrictJson(this.libraryPath, "\u4E66\u5E93");
    if (!parsed) return [];
    if (parsed.version !== 1 || !Array.isArray(parsed.roots)) {
      throw new MangaError("STORE_CORRUPT", 500, `\u4E66\u5E93\u914D\u7F6E\u6587\u4EF6\u683C\u5F0F\u4E0D\u53D7\u652F\u6301\uFF1A${this.libraryPath}`);
    }
    return parsed.roots.filter(
      (item) => Boolean(
        item && typeof item.id === "string" && typeof item.path === "string" && typeof item.label === "string" && typeof item.addedAt === "number"
      )
    ).map((item) => {
      const excluded = Array.isArray(item.excludedRelativePaths) ? [...new Set(item.excludedRelativePaths.filter((p) => typeof p === "string" && p.length > 0))] : [];
      return excluded.length > 0 ? { ...item, excludedRelativePaths: excluded } : { id: item.id, path: item.path, label: item.label, addedAt: item.addedAt };
    });
  }
  async writeRoots(roots) {
    await atomicWriteJson(this.libraryPath, { version: 1, roots });
  }
  async readProgressState() {
    await this.ensureMigrated();
    const parsed = await readStrictJson(this.progressPath, "\u9605\u8BFB\u8FDB\u5EA6");
    if (!parsed) {
      return { books: {}, bookPrefs: {} };
    }
    if (parsed.version !== 1 || typeof parsed.books !== "object" || parsed.books === null) {
      throw new MangaError("STORE_CORRUPT", 500, `\u9605\u8BFB\u8FDB\u5EA6\u6587\u4EF6\u683C\u5F0F\u4E0D\u53D7\u652F\u6301\uFF1A${this.progressPath}`);
    }
    const bookPrefs = parsed.bookPrefs && typeof parsed.bookPrefs === "object" && !Array.isArray(parsed.bookPrefs) ? parsed.bookPrefs : {};
    return {
      books: parsed.books,
      bookPrefs
    };
  }
  async updateProgress(input, chapterTitle) {
    const state = await this.readProgressState();
    const existing = state.books[input.bookId];
    if (existing && !input.force && existing.updatedAt > input.updatedAt) {
      return { progress: existing, accepted: false };
    }
    const completedSet = new Set(existing?.completedChapterIds ?? []);
    if (input.completed === true) {
      completedSet.add(input.chapterId);
    } else if (input.completed === false) {
      completedSet.delete(input.chapterId);
    } else if (input.position.kind === "pages" && input.position.totalPages > 0 && input.position.pageIndex >= input.position.totalPages - 1) {
      completedSet.add(input.chapterId);
    }
    const chapterPages = {
      ...existing?.chapterPages ?? {}
    };
    if (input.position.kind === "pages") {
      chapterPages[input.chapterId] = input.position.pageIndex;
    }
    const next = {
      bookId: input.bookId,
      chapterId: input.chapterId,
      chapterTitle,
      position: input.position,
      completedChapterIds: [...completedSet],
      chapterPages,
      updatedAt: input.updatedAt
    };
    state.books[input.bookId] = next;
    await atomicWriteJson(this.progressPath, {
      version: 1,
      books: state.books,
      bookPrefs: state.bookPrefs
    });
    return { progress: next, accepted: true };
  }
  async updateBookPreferences(bookId, patch) {
    const state = await this.readProgressState();
    const current = state.bookPrefs[bookId] ?? {};
    const next = { ...current };
    if (patch.favorite !== void 0) next.favorite = patch.favorite;
    if (patch.readingMode !== void 0) next.readingMode = patch.readingMode;
    if (patch.readingDirection !== void 0) next.readingDirection = patch.readingDirection;
    if (patch.fitMode !== void 0) next.fitMode = patch.fitMode;
    if (patch.spreadMode !== void 0) next.spreadMode = patch.spreadMode;
    state.bookPrefs[bookId] = next;
    await atomicWriteJson(this.progressPath, {
      version: 1,
      books: state.books,
      bookPrefs: state.bookPrefs
    });
    return next;
  }
  async readPreferences() {
    await this.ensureMigrated();
    const parsed = await readStrictJson(this.preferencesPath, "\u5168\u5C40\u9605\u8BFB\u504F\u597D");
    if (!parsed) return { ...DEFAULT_GLOBAL_PREFERENCES };
    if (parsed.version !== 1 || !parsed.preferences || typeof parsed.preferences !== "object") {
      throw new MangaError("STORE_CORRUPT", 500, `\u9605\u8BFB\u504F\u597D\u6587\u4EF6\u683C\u5F0F\u4E0D\u53D7\u652F\u6301\uFF1A${this.preferencesPath}`);
    }
    return {
      ...DEFAULT_GLOBAL_PREFERENCES,
      ...parsed.preferences
    };
  }
  async updatePreferences(patch) {
    const current = await this.readPreferences();
    const next = {
      defaultMode: patch.defaultMode ?? current.defaultMode,
      defaultDirection: patch.defaultDirection ?? current.defaultDirection,
      defaultFit: patch.defaultFit ?? current.defaultFit,
      stripMaxWidthPct: patch.stripMaxWidthPct !== void 0 ? Math.max(50, Math.min(100, Math.round(patch.stripMaxWidthPct))) : current.stripMaxWidthPct,
      darkCanvas: patch.darkCanvas ?? current.darkCanvas,
      preloadCount: patch.preloadCount !== void 0 ? Math.max(0, Math.min(6, Math.round(patch.preloadCount))) : current.preloadCount,
      privacyMode: patch.privacyMode ?? current.privacyMode,
      privacyStyle: patch.privacyStyle ?? current.privacyStyle,
      privacyMaskTitle: patch.privacyMaskTitle ?? current.privacyMaskTitle
    };
    await atomicWriteJson(this.preferencesPath, {
      version: 1,
      preferences: next
    });
    return next;
  }
  async ensureDimCacheLoaded() {
    if (this.dimCacheLoaded) return;
    this.dimCacheLoaded = true;
    try {
      const raw = await readFile6(this.indexCachePath, "utf8");
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && parsed.chapters && typeof parsed.chapters === "object") {
        this.dimCache = parsed.chapters;
      }
    } catch {
      this.dimCache = {};
    }
  }
  async getCachedChapterPages(chapterId, signature) {
    await this.ensureDimCacheLoaded();
    const entry = this.dimCache[chapterId];
    if (!entry || entry.signature !== signature) return null;
    return entry.pages;
  }
  async setCachedChapterPages(chapterId, signature, pages) {
    await this.ensureDimCacheLoaded();
    this.dimCache[chapterId] = { signature, pages, updatedAt: Date.now() };
    const keys = Object.keys(this.dimCache);
    if (keys.length > 600) {
      keys.sort((a, b) => this.dimCache[a].updatedAt - this.dimCache[b].updatedAt);
      for (const oldKey of keys.slice(0, keys.length - 500)) {
        delete this.dimCache[oldKey];
      }
    }
    this.scheduleDimFlush();
  }
  scheduleDimFlush() {
    if (this.dimFlushTimer) return;
    this.dimFlushTimer = setTimeout(() => {
      this.dimFlushTimer = null;
      void atomicWriteJson(this.indexCachePath, {
        version: 1,
        chapters: this.dimCache
      }).catch(() => void 0);
    }, 1e3);
    this.dimFlushTimer.unref?.();
  }
  async flushIndexCache() {
    if (this.dimFlushTimer) {
      clearTimeout(this.dimFlushTimer);
      this.dimFlushTimer = null;
    }
    if (!this.dimCacheLoaded) return;
    await atomicWriteJson(this.indexCachePath, {
      version: 1,
      chapters: this.dimCache
    }).catch(() => void 0);
  }
};

// src/service/server.ts
var SERVICE_VERSION = "0.4.0";
var MAX_JSON_BODY_BYTES = 64 * 1024;
var VALID_QUALITIES = /* @__PURE__ */ new Set(["saver", "balanced", "original"]);
var VALID_MODES = /* @__PURE__ */ new Set(["strip", "paged"]);
var VALID_DIRECTIONS = /* @__PURE__ */ new Set(["rtl", "ltr"]);
var VALID_FITS = /* @__PURE__ */ new Set(["width", "height", "contain"]);
var VALID_CACHE_SCOPES = /* @__PURE__ */ new Set(["all", "thumbs", "pages", "cbr"]);
var VALID_PRIVACY_STYLES = /* @__PURE__ */ new Set(["mosaic", "blur", "solid"]);
function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}
function sendBytes(res, status, bytes, mime) {
  res.writeHead(status, {
    "Content-Type": mime,
    "Content-Length": String(bytes.byteLength),
    "Cache-Control": "no-store"
  });
  res.end(bytes);
}
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let failed = false;
    req.on("data", (chunk) => {
      if (failed) return;
      size += chunk.length;
      if (size > MAX_JSON_BODY_BYTES) {
        failed = true;
        chunks.length = 0;
        reject(new MangaError("PAYLOAD_TOO_LARGE", 413, "\u8BF7\u6C42\u4F53\u8D85\u8FC7 64 KiB \u4E0A\u9650"));
        return;
      }
      chunks.push(chunk);
    });
    req.on("error", () => reject(new MangaError("INVALID_REQUEST", 400, "\u8BF7\u6C42\u8FDE\u63A5\u4E2D\u65AD")));
    req.on("end", () => {
      if (failed) return;
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("not object");
        }
        resolve(parsed);
      } catch {
        reject(new MangaError("INVALID_JSON", 400, "\u8BF7\u6C42\u4F53\u5FC5\u987B\u662F\u6709\u6548\u7684 JSON \u5BF9\u8C61"));
      }
    });
  });
}
function tokenMatches(header, expectedToken) {
  if (typeof header !== "string") return false;
  const expected = `Bearer ${expectedToken}`;
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
function requireString(obj, key, maxLen) {
  const value = typeof obj[key] === "string" ? obj[key].trim() : "";
  if (!value) throw new MangaError("INVALID_REQUEST", 400, `\u7F3A\u5C11\u53C2\u6570 ${key}`);
  if (value.length > maxLen) throw new MangaError("INVALID_REQUEST", 400, `\u53C2\u6570 ${key} \u8FC7\u957F`);
  return value;
}
function optionalString(obj, key, maxLen) {
  if (obj[key] === void 0) return void 0;
  if (typeof obj[key] !== "string") {
    throw new MangaError("INVALID_REQUEST", 400, `\u53C2\u6570 ${key} \u5FC5\u987B\u662F\u5B57\u7B26\u4E32`);
  }
  const value = obj[key].trim();
  if (value.length > maxLen) throw new MangaError("INVALID_REQUEST", 400, `\u53C2\u6570 ${key} \u8FC7\u957F`);
  return value || void 0;
}
function parseStringList(raw, key, maxItems = 2e3) {
  if (raw === void 0) return [];
  if (!Array.isArray(raw)) {
    throw new MangaError("INVALID_REQUEST", 400, `${key} \u5FC5\u987B\u662F\u5B57\u7B26\u4E32\u6570\u7EC4`);
  }
  if (raw.length > maxItems) {
    throw new MangaError("INVALID_REQUEST", 400, `${key} \u6761\u76EE\u8FC7\u591A`);
  }
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of raw) {
    if (typeof item !== "string" || item.length === 0 || item.length > 1024) {
      throw new MangaError("INVALID_REQUEST", 400, `${key} \u5305\u542B\u65E0\u6548\u8DEF\u5F84\u9879`);
    }
    if (!seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}
function parsePosition(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new MangaError("INVALID_REQUEST", 400, "position \u5FC5\u987B\u662F\u5BF9\u8C61");
  }
  const rec = raw;
  if (rec.kind === "pages") {
    const pageIndex = Number(rec.pageIndex);
    const totalPages = Number(rec.totalPages);
    if (!Number.isInteger(pageIndex) || pageIndex < 0) {
      throw new MangaError("INVALID_REQUEST", 400, "pageIndex \u5FC5\u987B\u662F\u975E\u8D1F\u6574\u6570");
    }
    if (!Number.isInteger(totalPages) || totalPages < 0) {
      throw new MangaError("INVALID_REQUEST", 400, "totalPages \u5FC5\u987B\u662F\u975E\u8D1F\u6574\u6570");
    }
    const scrollRatio = rec.scrollRatio === void 0 ? void 0 : Number(rec.scrollRatio);
    if (scrollRatio !== void 0 && (!Number.isFinite(scrollRatio) || scrollRatio < 0 || scrollRatio > 1)) {
      throw new MangaError("INVALID_REQUEST", 400, "scrollRatio \u5FC5\u987B\u5728 0 \u5230 1 \u4E4B\u95F4");
    }
    return {
      kind: "pages",
      pageIndex,
      totalPages,
      ...scrollRatio !== void 0 ? { scrollRatio } : {}
    };
  }
  if (rec.kind === "text") {
    const charOffset = Number(rec.charOffset);
    if (!Number.isInteger(charOffset) || charOffset < 0) {
      throw new MangaError("INVALID_REQUEST", 400, "charOffset \u5FC5\u987B\u662F\u975E\u8D1F\u6574\u6570");
    }
    const scrollRatio = rec.scrollRatio === void 0 ? void 0 : Number(rec.scrollRatio);
    return {
      kind: "text",
      charOffset,
      ...scrollRatio !== void 0 && Number.isFinite(scrollRatio) ? { scrollRatio } : {}
    };
  }
  throw new MangaError("INVALID_REQUEST", 400, "\u4E0D\u652F\u6301\u7684 position.kind");
}
function toBookSummary(book, progress, bookPrefs) {
  const knownPages = book.chapters.every((c) => c.pageCount !== null) ? book.chapters.reduce((sum, c) => sum + (c.pageCount ?? 0), 0) : null;
  return {
    id: book.id,
    rootId: book.rootId,
    rootLabel: book.rootLabel,
    kind: book.kind,
    title: book.title,
    relativePath: book.relativePath,
    folderPath: book.folderPath,
    formats: book.formats,
    chapterCount: book.chapters.length,
    chapterTitles: book.chapters.slice(0, 200).map((c) => c.title),
    pageCount: knownPages,
    updatedAt: book.updatedAt,
    hasCover: book.chapters.length > 0 || book.coverFilePath !== null,
    coverSignature: book.coverSignature,
    favorite: bookPrefs.favorite === true,
    progress,
    bookPrefs
  };
}
function toChapterSummary(book, progress) {
  const completed = new Set(progress?.completedChapterIds ?? []);
  const chapterPages = progress?.chapterPages ?? {};
  return book.chapters.map((chapter) => ({
    id: chapter.id,
    bookId: chapter.bookId,
    title: chapter.title,
    relativePath: chapter.relativePath,
    format: chapter.format,
    contentKind: chapter.contentKind,
    pageCount: chapter.pageCount,
    sizeBytes: chapter.sizeBytes,
    mtimeMs: Math.round(chapter.mtimeMs),
    index: chapter.index,
    completed: completed.has(chapter.id),
    lastPageIndex: typeof chapterPages[chapter.id] === "number" ? chapterPages[chapter.id] : null
  }));
}
function createMangaService(options) {
  const env = options.env ?? process.env;
  const homeDir = options.homeDir ?? os4.homedir();
  const cacheBaseDir = options.dataDir ?? resolveDataDir(env, homeDir);
  const configDir = options.dataDir ?? resolveConfigDir(env, homeDir);
  const store = new MangaStore(configDir, {
    cacheDir: cacheBaseDir,
    legacyDir: cacheBaseDir !== configDir ? cacheBaseDir : null
  });
  const cache = new CacheManager(cacheBaseDir);
  const workDir = path10.join(cacheBaseDir, "tmp");
  const hostBridge = env.OPENCHAMBER_HOST_CALLBACK_URL ? createServiceHost({ env }) : null;
  let toolsPromise = null;
  const getTools = () => {
    if (options.toolsOverride) return Promise.resolve(options.toolsOverride);
    if (!toolsPromise) toolsPromise = detectTools(env.PATH);
    return toolsPromise;
  };
  let scanCache = null;
  let activeScan = null;
  let writeChain = Promise.resolve();
  const serializeWrite = (action) => {
    const next = writeChain.then(() => action(), () => action());
    writeChain = next.catch(() => void 0);
    return next;
  };
  const ensureScan = async (force = false) => {
    if (!force && scanCache) return scanCache;
    if (activeScan) return activeScan;
    const promise = (async () => {
      const roots = await store.readRoots();
      const result = await scanLibraryRoots(roots);
      scanCache = result;
      return result;
    })();
    activeScan = promise;
    try {
      return await promise;
    } finally {
      if (activeScan === promise) activeScan = null;
    }
  };
  const getAdapterContext = async () => ({
    tools: await getTools(),
    cache,
    store,
    workDir
  });
  const buildBootstrap = async (forceScan = false) => {
    const [roots, scan, progressState, preferences, tools, cacheStats] = await Promise.all([
      store.readRoots(),
      ensureScan(forceScan),
      store.readProgressState(),
      store.readPreferences(),
      getTools(),
      cache.getStats()
    ]);
    const books = scan.books.map(
      (book) => toBookSummary(
        book,
        progressState.books[book.id] ?? null,
        progressState.bookPrefs[book.id] ?? {}
      )
    );
    const recent = books.filter((b) => b.progress !== null).sort((a, b) => (b.progress?.updatedAt ?? 0) - (a.progress?.updatedAt ?? 0)).slice(0, 6);
    return {
      version: SERVICE_VERSION,
      roots,
      books,
      recent,
      subdirectories: scan.subdirectories,
      excludedCounts: scan.excludedCounts,
      preferences,
      capabilities: buildCapabilities(tools),
      cacheStats,
      warnings: scan.warnings,
      unsupportedCount: scan.unsupportedCount,
      scannedAt: scan.scannedAt
    };
  };
  const handleRequest = async (req, res) => {
    if (!tokenMatches(req.headers.authorization, options.token)) {
      throw new MangaError("UNAUTHORIZED", 401, "unauthorized");
    }
    let url;
    try {
      url = new URL(req.url ?? "/", "http://127.0.0.1");
    } catch {
      throw new MangaError("INVALID_REQUEST", 400, "\u8BF7\u6C42\u5730\u5740\u683C\u5F0F\u4E0D\u6B63\u786E");
    }
    const method = req.method ?? "GET";
    const pathname = url.pathname;
    if (pathname === "/health") {
      if (method !== "GET") throw new MangaError("METHOD_NOT_ALLOWED", 405, "\u4EC5\u652F\u6301 GET");
      sendJson(res, 200, { ok: true, version: SERVICE_VERSION });
      return;
    }
    if (pathname === "/api/bootstrap" && method === "GET") {
      sendJson(res, 200, await buildBootstrap(false));
      return;
    }
    if (pathname === "/api/fs/browse" && method === "GET") {
      const target = url.searchParams.get("path");
      sendJson(res, 200, await browseDirectory(target, homeDir));
      return;
    }
    if (pathname === "/api/roots/preview" && method === "POST") {
      const body = await readJsonBody(req);
      const rawPath = requireString(body, "path", 1024);
      const customLabel = optionalString(body, "label", 80);
      const canonical = await resolveCanonicalDirectory(rawPath, homeDir);
      const label = customLabel || path10.basename(canonical) || canonical;
      const preview = await previewDirectoryBooks(canonical, label);
      sendJson(res, 200, preview);
      return;
    }
    if (pathname === "/api/roots/books" && method === "GET") {
      const rootId = url.searchParams.get("rootId")?.trim() ?? "";
      if (!rootId) throw new MangaError("INVALID_REQUEST", 400, "\u7F3A\u5C11 rootId");
      const roots = await store.readRoots();
      const target = roots.find((r) => r.id === rootId);
      if (!target) throw new MangaError("NOT_FOUND", 404, "\u672A\u627E\u5230\u6307\u5B9A\u7684\u4E66\u5E93\u6839\u76EE\u5F55");
      const preview = await previewDirectoryBooks(
        target.path,
        target.label,
        target.excludedRelativePaths ?? [],
        target.id
      );
      sendJson(res, 200, preview);
      return;
    }
    if (pathname === "/api/roots/selection" && method === "PUT") {
      const body = await readJsonBody(req);
      const rootId = requireString(body, "rootId", 64);
      const excludedRelativePaths = parseStringList(body.excludedRelativePaths, "excludedRelativePaths");
      await serializeWrite(async () => {
        const roots = await store.readRoots();
        const idx = roots.findIndex((r) => r.id === rootId);
        if (idx < 0) throw new MangaError("NOT_FOUND", 404, "\u672A\u627E\u5230\u6307\u5B9A\u7684\u4E66\u5E93\u6839\u76EE\u5F55");
        const next = roots.map((r, i) => {
          if (i !== idx) return r;
          return excludedRelativePaths.length > 0 ? { ...r, excludedRelativePaths } : { id: r.id, path: r.path, label: r.label, addedAt: r.addedAt };
        });
        await store.writeRoots(next);
        scanCache = null;
      });
      const bootstrap = await buildBootstrap(true);
      sendJson(res, 200, { bootstrap });
      return;
    }
    if (pathname === "/api/books/exclude" && method === "POST") {
      const body = await readJsonBody(req);
      const bookId = requireString(body, "bookId", 64);
      const scan = await ensureScan(false);
      const book = scan.booksById.get(bookId);
      if (!book) throw new MangaError("NOT_FOUND", 404, "\u672A\u627E\u5230\u8BE5\u4E66\u7C4D");
      await serializeWrite(async () => {
        const roots = await store.readRoots();
        const idx = roots.findIndex((r) => r.id === book.rootId);
        if (idx < 0) throw new MangaError("NOT_FOUND", 404, "\u672A\u627E\u5230\u6240\u5C5E\u4E66\u5E93\u6839\u76EE\u5F55");
        const next = roots.map((r, i) => {
          if (i !== idx) return r;
          const set = new Set(r.excludedRelativePaths ?? []);
          set.add(book.relativePath);
          return { ...r, excludedRelativePaths: [...set] };
        });
        await store.writeRoots(next);
        scanCache = null;
      });
      const bootstrap = await buildBootstrap(true);
      sendJson(res, 200, { bootstrap, excludedTitle: book.title });
      return;
    }
    if (pathname === "/api/roots" && method === "POST") {
      const body = await readJsonBody(req);
      const rawPath = requireString(body, "path", 1024);
      const customLabel = optionalString(body, "label", 80);
      const excludedRelativePaths = parseStringList(body.excludedRelativePaths, "excludedRelativePaths");
      const canonical = await resolveCanonicalDirectory(rawPath, homeDir);
      const added = await serializeWrite(async () => {
        const roots = await store.readRoots();
        if (roots.some((r) => r.path === canonical)) {
          throw new MangaError("DUPLICATE_ROOT", 400, "\u8BE5\u76EE\u5F55\u5DF2\u5728\u4E66\u5E93\u5217\u8868\u4E2D");
        }
        if (roots.length >= 24) {
          throw new MangaError("TOO_MANY_ROOTS", 400, "\u4E66\u5E93\u6839\u76EE\u5F55\u6570\u91CF\u5DF2\u8FBE\u4E0A\u9650\uFF0824\uFF09");
        }
        const root = {
          id: randomBytes5(6).toString("hex"),
          path: canonical,
          label: customLabel || path10.basename(canonical) || canonical,
          addedAt: Date.now(),
          ...excludedRelativePaths.length > 0 ? { excludedRelativePaths } : {}
        };
        await store.writeRoots([...roots, root]);
        scanCache = null;
        return root;
      });
      const bootstrap = await buildBootstrap(true);
      sendJson(res, 200, { root: added, bootstrap });
      return;
    }
    if (pathname === "/api/roots" && method === "DELETE") {
      const id = url.searchParams.get("id")?.trim() ?? "";
      if (!id) throw new MangaError("INVALID_REQUEST", 400, "\u7F3A\u5C11\u76EE\u5F55 id");
      await serializeWrite(async () => {
        const roots = await store.readRoots();
        const next = roots.filter((r) => r.id !== id);
        if (next.length === roots.length) {
          throw new MangaError("NOT_FOUND", 404, "\u672A\u627E\u5230\u6307\u5B9A\u7684\u4E66\u5E93\u6839\u76EE\u5F55");
        }
        await store.writeRoots(next);
        scanCache = null;
      });
      const bootstrap = await buildBootstrap(true);
      sendJson(res, 200, { bootstrap });
      return;
    }
    if (pathname === "/api/library/rescan" && method === "POST") {
      scanCache = null;
      sendJson(res, 200, await buildBootstrap(true));
      return;
    }
    if (pathname === "/api/books/detail" && method === "GET") {
      const bookId = url.searchParams.get("bookId")?.trim() ?? "";
      if (!bookId) throw new MangaError("INVALID_REQUEST", 400, "\u7F3A\u5C11 bookId");
      const [scan, progressState] = await Promise.all([
        ensureScan(false),
        store.readProgressState()
      ]);
      const book = scan.booksById.get(bookId);
      if (!book) throw new MangaError("NOT_FOUND", 404, "\u672A\u627E\u5230\u8BE5\u6F2B\u753B\uFF0C\u8BF7\u5C1D\u8BD5\u91CD\u65B0\u626B\u63CF\u4E66\u5E93");
      const progress = progressState.books[book.id] ?? null;
      const bookPrefs = progressState.bookPrefs[book.id] ?? {};
      const payload = {
        book: toBookSummary(book, progress, bookPrefs),
        chapters: toChapterSummary(book, progress),
        progress,
        bookPrefs
      };
      sendJson(res, 200, payload);
      return;
    }
    if (pathname === "/api/chapters/pages" && method === "GET") {
      const chapterId = url.searchParams.get("chapterId")?.trim() ?? "";
      if (!chapterId) throw new MangaError("INVALID_REQUEST", 400, "\u7F3A\u5C11 chapterId");
      const [scan, progressState, ctx] = await Promise.all([
        ensureScan(false),
        store.readProgressState(),
        getAdapterContext()
      ]);
      const chapter = scan.chaptersById.get(chapterId);
      if (!chapter) throw new MangaError("NOT_FOUND", 404, "\u672A\u627E\u5230\u8BE5\u7AE0\u8282\uFF0C\u8BF7\u91CD\u65B0\u626B\u63CF\u4E66\u5E93");
      const book = scan.booksById.get(chapter.bookId);
      if (!book) throw new MangaError("NOT_FOUND", 404, "\u672A\u627E\u5230\u7AE0\u8282\u6240\u5C5E\u6F2B\u753B");
      const adapter = getFormatAdapter(chapter.format);
      const pages = await adapter.listPages(chapter, ctx);
      chapter.pageCount = pages.length;
      const progress = progressState.books[book.id] ?? null;
      const summary = toChapterSummary(book, progress)[chapter.index];
      const prevChapter = chapter.index > 0 ? book.chapters[chapter.index - 1] : null;
      const nextChapter = chapter.index + 1 < book.chapters.length ? book.chapters[chapter.index + 1] : null;
      const payload = {
        bookId: book.id,
        bookTitle: book.title,
        chapter: summary,
        contentKind: chapter.contentKind,
        pages,
        prevChapterId: prevChapter?.id ?? null,
        nextChapterId: nextChapter?.id ?? null,
        progress
      };
      sendJson(res, 200, payload);
      return;
    }
    if (pathname === "/api/cover" && method === "GET") {
      const bookId = url.searchParams.get("bookId")?.trim() ?? "";
      if (!bookId) throw new MangaError("INVALID_REQUEST", 400, "\u7F3A\u5C11 bookId");
      const wParam = Number(url.searchParams.get("w") ?? "360");
      const width = Number.isFinite(wParam) ? wParam : 360;
      const encoding = url.searchParams.get("encoding");
      const [scan, ctx] = await Promise.all([ensureScan(false), getAdapterContext()]);
      const book = scan.booksById.get(bookId);
      if (!book) throw new MangaError("NOT_FOUND", 404, "\u672A\u627E\u5230\u8BE5\u6F2B\u753B");
      const result = await readBookCover(book, width, ctx);
      if (encoding === "base64") {
        sendJson(res, 200, {
          mime: result.mime,
          base64: result.bytes.toString("base64"),
          size: result.bytes.byteLength
        });
      } else {
        sendBytes(res, 200, result.bytes, result.mime);
      }
      return;
    }
    if (pathname === "/api/page" && method === "GET") {
      const chapterId = url.searchParams.get("chapterId")?.trim() ?? "";
      const pageRaw = url.searchParams.get("page");
      const qualityRaw = url.searchParams.get("quality") ?? "balanced";
      const encoding = url.searchParams.get("encoding");
      if (!chapterId) throw new MangaError("INVALID_REQUEST", 400, "\u7F3A\u5C11 chapterId");
      const pageIndex = Number(pageRaw);
      if (pageRaw === null || !Number.isInteger(pageIndex) || pageIndex < 0) {
        throw new MangaError("INVALID_REQUEST", 400, "page \u5FC5\u987B\u662F\u975E\u8D1F\u6574\u6570");
      }
      if (!VALID_QUALITIES.has(qualityRaw)) {
        throw new MangaError("INVALID_REQUEST", 400, "quality \u5FC5\u987B\u662F saver / balanced / original");
      }
      const [scan, ctx] = await Promise.all([ensureScan(false), getAdapterContext()]);
      const chapter = scan.chaptersById.get(chapterId);
      if (!chapter) throw new MangaError("NOT_FOUND", 404, "\u672A\u627E\u5230\u8BE5\u7AE0\u8282");
      const adapter = getFormatAdapter(chapter.format);
      const result = await adapter.readPage(chapter, pageIndex, qualityRaw, ctx);
      if (encoding === "base64") {
        if (result.bytes.byteLength > 5 * 1024 * 1024) {
          throw new MangaError("PAGE_TOO_LARGE", 413, "\u5F53\u524D\u5BBF\u4E3B\u4E0D\u652F\u6301\u4E8C\u8FDB\u5236\u4F20\u8F93\u4E14\u56FE\u7247\u8FC7\u5927");
        }
        sendJson(res, 200, {
          mime: result.mime,
          base64: result.bytes.toString("base64"),
          size: result.bytes.byteLength
        });
      } else {
        sendBytes(res, 200, result.bytes, result.mime);
      }
      return;
    }
    if (pathname === "/api/progress" && method === "PUT") {
      const body = await readJsonBody(req);
      const bookId = requireString(body, "bookId", 64);
      const chapterId = requireString(body, "chapterId", 64);
      const position = parsePosition(body.position);
      const updatedAt = Number(body.updatedAt ?? Date.now());
      if (!Number.isFinite(updatedAt) || updatedAt <= 0) {
        throw new MangaError("INVALID_REQUEST", 400, "updatedAt \u5FC5\u987B\u662F\u6709\u6548\u65F6\u95F4\u6233");
      }
      const completed = body.completed === void 0 ? void 0 : typeof body.completed === "boolean" ? body.completed : (() => {
        throw new MangaError("INVALID_REQUEST", 400, "completed \u5FC5\u987B\u662F\u5E03\u5C14\u503C");
      })();
      const force = body.force === true;
      const scan = await ensureScan(false);
      const chapter = scan.chaptersById.get(chapterId);
      if (!chapter || chapter.bookId !== bookId) {
        throw new MangaError("NOT_FOUND", 404, "\u672A\u627E\u5230\u5BF9\u5E94\u7684\u6F2B\u753B\u7AE0\u8282");
      }
      const input = {
        bookId,
        chapterId,
        position,
        completed,
        updatedAt: Math.round(updatedAt),
        force
      };
      const result = await serializeWrite(() => store.updateProgress(input, chapter.title));
      if (result.accepted && hostBridge) {
        void hostBridge.emit("progress-updated", {
          bookId,
          chapterId,
          updatedAt: result.progress.updatedAt,
          pageIndex: result.progress.position.kind === "pages" ? result.progress.position.pageIndex : 0
        }).catch(() => void 0);
      }
      sendJson(res, 200, result);
      return;
    }
    if (pathname === "/api/books/meta" && method === "PATCH") {
      const body = await readJsonBody(req);
      const bookId = requireString(body, "bookId", 64);
      const patch = {};
      if (body.favorite !== void 0) {
        if (typeof body.favorite !== "boolean") {
          throw new MangaError("INVALID_REQUEST", 400, "favorite \u5FC5\u987B\u662F\u5E03\u5C14\u503C");
        }
        patch.favorite = body.favorite;
      }
      if (body.readingMode !== void 0) {
        if (!VALID_MODES.has(body.readingMode)) {
          throw new MangaError("INVALID_REQUEST", 400, "readingMode \u5FC5\u987B\u662F strip \u6216 paged");
        }
        patch.readingMode = body.readingMode;
      }
      if (body.readingDirection !== void 0) {
        if (!VALID_DIRECTIONS.has(body.readingDirection)) {
          throw new MangaError("INVALID_REQUEST", 400, "readingDirection \u5FC5\u987B\u662F rtl \u6216 ltr");
        }
        patch.readingDirection = body.readingDirection;
      }
      if (body.fitMode !== void 0) {
        if (!VALID_FITS.has(body.fitMode)) {
          throw new MangaError("INVALID_REQUEST", 400, "fitMode \u5FC5\u987B\u662F width / height / contain");
        }
        patch.fitMode = body.fitMode;
      }
      if (body.spreadMode !== void 0) {
        if (typeof body.spreadMode !== "boolean") {
          throw new MangaError("INVALID_REQUEST", 400, "spreadMode \u5FC5\u987B\u662F\u5E03\u5C14\u503C");
        }
        patch.spreadMode = body.spreadMode;
      }
      const bookPrefs = await serializeWrite(() => store.updateBookPreferences(bookId, patch));
      sendJson(res, 200, { bookPrefs });
      return;
    }
    if (pathname === "/api/preferences" && method === "PATCH") {
      const body = await readJsonBody(req);
      const patch = {};
      if (body.defaultMode !== void 0) {
        if (!VALID_MODES.has(body.defaultMode)) {
          throw new MangaError("INVALID_REQUEST", 400, "defaultMode \u65E0\u6548");
        }
        patch.defaultMode = body.defaultMode;
      }
      if (body.defaultDirection !== void 0) {
        if (!VALID_DIRECTIONS.has(body.defaultDirection)) {
          throw new MangaError("INVALID_REQUEST", 400, "defaultDirection \u65E0\u6548");
        }
        patch.defaultDirection = body.defaultDirection;
      }
      if (body.defaultFit !== void 0) {
        if (!VALID_FITS.has(body.defaultFit)) {
          throw new MangaError("INVALID_REQUEST", 400, "defaultFit \u65E0\u6548");
        }
        patch.defaultFit = body.defaultFit;
      }
      if (body.stripMaxWidthPct !== void 0) {
        const num = Number(body.stripMaxWidthPct);
        if (!Number.isFinite(num)) throw new MangaError("INVALID_REQUEST", 400, "stripMaxWidthPct \u65E0\u6548");
        patch.stripMaxWidthPct = num;
      }
      if (body.darkCanvas !== void 0) {
        if (typeof body.darkCanvas !== "boolean") {
          throw new MangaError("INVALID_REQUEST", 400, "darkCanvas \u5FC5\u987B\u662F\u5E03\u5C14\u503C");
        }
        patch.darkCanvas = body.darkCanvas;
      }
      if (body.preloadCount !== void 0) {
        const num = Number(body.preloadCount);
        if (!Number.isFinite(num)) throw new MangaError("INVALID_REQUEST", 400, "preloadCount \u65E0\u6548");
        patch.preloadCount = num;
      }
      if (body.privacyMode !== void 0) {
        if (typeof body.privacyMode !== "boolean") {
          throw new MangaError("INVALID_REQUEST", 400, "privacyMode \u5FC5\u987B\u662F\u5E03\u5C14\u503C");
        }
        patch.privacyMode = body.privacyMode;
      }
      if (body.privacyStyle !== void 0) {
        if (!VALID_PRIVACY_STYLES.has(body.privacyStyle)) {
          throw new MangaError("INVALID_REQUEST", 400, "privacyStyle \u5FC5\u987B\u662F mosaic / blur / solid");
        }
        patch.privacyStyle = body.privacyStyle;
      }
      if (body.privacyMaskTitle !== void 0) {
        if (typeof body.privacyMaskTitle !== "boolean") {
          throw new MangaError("INVALID_REQUEST", 400, "privacyMaskTitle \u5FC5\u987B\u662F\u5E03\u5C14\u503C");
        }
        patch.privacyMaskTitle = body.privacyMaskTitle;
      }
      const preferences = await serializeWrite(() => store.updatePreferences(patch));
      sendJson(res, 200, { preferences });
      return;
    }
    if (pathname === "/api/cache/clear" && method === "POST") {
      const body = await readJsonBody(req);
      const scope = body.scope ?? "all";
      if (!VALID_CACHE_SCOPES.has(scope)) {
        throw new MangaError("INVALID_REQUEST", 400, "scope \u5FC5\u987B\u662F all / thumbs / pages / cbr");
      }
      const cacheStats = await cache.clear(scope);
      sendJson(res, 200, { cacheStats });
      return;
    }
    throw new MangaError("NOT_FOUND", 404, `\u672A\u77E5\u8DEF\u7531\uFF1A${method} ${pathname}`);
  };
  const server = http.createServer((req, res) => {
    void handleRequest(req, res).catch((err) => {
      if (res.headersSent) {
        res.end();
        return;
      }
      if (isMangaError(err)) {
        sendJson(res, err.status, { ok: false, code: err.code, error: err.message });
        return;
      }
      const message = err instanceof Error ? err.message : "\u670D\u52A1\u5185\u90E8\u9519\u8BEF";
      sendJson(res, 500, { ok: false, code: "INTERNAL_ERROR", error: message });
    });
  });
  const dispose = async () => {
    cache.dispose();
    await store.flushIndexCache();
    await new Promise((resolve) => {
      if (!server.listening) {
        resolve();
        return;
      }
      server.close(() => resolve());
    });
  };
  return { server, store, cache, dispose };
}

// src/service/main.ts
var port = Number(process.env.OPENCHAMBER_SERVICE_PORT);
var token = process.env.OPENCHAMBER_SERVICE_TOKEN ?? "";
if (!Number.isInteger(port) || port <= 0 || !token) {
  console.error("OPENCHAMBER_SERVICE_PORT and OPENCHAMBER_SERVICE_TOKEN are required");
  process.exit(1);
}
var service = createMangaService({ token, env: process.env });
service.server.listen(port, "127.0.0.1");
var shutdown = () => {
  void service.dispose().finally(() => process.exit(0));
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
