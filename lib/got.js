var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod2) => function __require() {
  try {
    return mod2 || (0, cb[__getOwnPropNames(cb)[0]])((mod2 = { exports: {} }).exports, mod2), mod2.exports;
  } catch (e) {
    throw mod2 = 0, e;
  }
};
var __export = (target, all2) => {
  for (var name in all2)
    __defProp(target, name, { get: all2[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod2, isNodeMode, target) => (target = mod2 != null ? __create(__getProtoOf(mod2)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod2 || !mod2.__esModule ? __defProp(target, "default", { value: mod2, enumerable: true }) : target,
  mod2
));
var __toCommonJS = (mod2) => __copyProps(__defProp({}, "__esModule", { value: true }), mod2);

// node_modules/http-cache-semantics/index.js
var require_http_cache_semantics = __commonJS({
  "node_modules/http-cache-semantics/index.js"(exports2, module2) {
    "use strict";
    var statusCodeCacheableByDefault = /* @__PURE__ */ new Set([
      200,
      203,
      204,
      206,
      300,
      301,
      308,
      404,
      405,
      410,
      414,
      501
    ]);
    var understoodStatuses = /* @__PURE__ */ new Set([
      200,
      203,
      204,
      300,
      301,
      302,
      303,
      307,
      308,
      404,
      405,
      410,
      414,
      501
    ]);
    var errorStatusCodes = /* @__PURE__ */ new Set([
      500,
      502,
      503,
      504
    ]);
    var hopByHopHeaders = {
      date: true,
      // included, because we add Age update Date
      connection: true,
      "keep-alive": true,
      "proxy-authenticate": true,
      "proxy-authorization": true,
      te: true,
      trailer: true,
      "transfer-encoding": true,
      upgrade: true
    };
    var excludedFromRevalidationUpdate = {
      // Since the old body is reused, it doesn't make sense to change properties of the body
      "content-length": true,
      "content-encoding": true,
      "transfer-encoding": true,
      "content-range": true
    };
    function toNumberOrZero(s) {
      const n2 = parseInt(s, 10);
      return isFinite(n2) ? n2 : 0;
    }
    __name(toNumberOrZero, "toNumberOrZero");
    function isErrorResponse(response) {
      if (!response) {
        return true;
      }
      return errorStatusCodes.has(response.status);
    }
    __name(isErrorResponse, "isErrorResponse");
    function parseCacheControl(header) {
      const cc = {};
      if (!header) return cc;
      const parts = header.trim().split(/,/);
      for (const part of parts) {
        const [k, v] = part.split(/=/, 2);
        cc[k.trim()] = v === void 0 ? true : v.trim().replace(/^"|"$/g, "");
      }
      return cc;
    }
    __name(parseCacheControl, "parseCacheControl");
    function formatCacheControl(cc) {
      let parts = [];
      for (const k in cc) {
        const v = cc[k];
        parts.push(v === true ? k : k + "=" + v);
      }
      if (!parts.length) {
        return void 0;
      }
      return parts.join(", ");
    }
    __name(formatCacheControl, "formatCacheControl");
    module2.exports = class CachePolicy {
      static {
        __name(this, "CachePolicy");
      }
      /**
       * Creates a new CachePolicy instance.
       * @param {HttpRequest} req - Incoming client request.
       * @param {HttpResponse} res - Received server response.
       * @param {Object} [options={}] - Configuration options.
       * @param {boolean} [options.shared=true] - Is the cache shared (a public proxy)? `false` for personal browser caches.
       * @param {number} [options.cacheHeuristic=0.1] - Fallback heuristic (age fraction) for cache duration.
       * @param {number} [options.immutableMinTimeToLive=86400000] - Minimum TTL for immutable responses in milliseconds.
       * @param {boolean} [options.ignoreCargoCult=false] - Detect nonsense cache headers, and override them.
       * @param {any} [options._fromObject] - Internal parameter for deserialization. Do not use.
       */
      constructor(req, res, {
        shared,
        cacheHeuristic,
        immutableMinTimeToLive,
        ignoreCargoCult,
        _fromObject
      } = {}) {
        if (_fromObject) {
          this._fromObject(_fromObject);
          return;
        }
        if (!res || !res.headers) {
          throw Error("Response headers missing");
        }
        this._assertRequestHasHeaders(req);
        this._responseTime = this.now();
        this._isShared = shared !== false;
        this._ignoreCargoCult = !!ignoreCargoCult;
        this._cacheHeuristic = void 0 !== cacheHeuristic ? cacheHeuristic : 0.1;
        this._immutableMinTtl = void 0 !== immutableMinTimeToLive ? immutableMinTimeToLive : 24 * 3600 * 1e3;
        this._status = "status" in res ? res.status : 200;
        this._resHeaders = res.headers;
        this._rescc = parseCacheControl(res.headers["cache-control"]);
        this._method = "method" in req ? req.method : "GET";
        this._url = req.url;
        this._host = req.headers.host;
        this._noAuthorization = !req.headers.authorization;
        this._reqHeaders = res.headers.vary ? req.headers : null;
        this._reqcc = parseCacheControl(req.headers["cache-control"]);
        if (this._ignoreCargoCult && "pre-check" in this._rescc && "post-check" in this._rescc) {
          delete this._rescc["pre-check"];
          delete this._rescc["post-check"];
          delete this._rescc["no-cache"];
          delete this._rescc["no-store"];
          delete this._rescc["must-revalidate"];
          this._resHeaders = Object.assign({}, this._resHeaders, {
            "cache-control": formatCacheControl(this._rescc)
          });
          delete this._resHeaders.expires;
          delete this._resHeaders.pragma;
        }
        if (res.headers["cache-control"] == null && /no-cache/.test(res.headers.pragma)) {
          this._rescc["no-cache"] = true;
        }
      }
      /**
       * You can monkey-patch it for testing.
       * @returns {number} Current time in milliseconds.
       */
      now() {
        return Date.now();
      }
      /**
       * Determines if the response is storable in a cache.
       * @returns {boolean} `false` if can never be cached.
       */
      storable() {
        return !!(!this._reqcc["no-store"] && // A cache MUST NOT store a response to any request, unless:
        // The request method is understood by the cache and defined as being cacheable, and
        ("GET" === this._method || "HEAD" === this._method || "POST" === this._method && this._hasExplicitExpiration()) && // the response status code is understood by the cache, and
        understoodStatuses.has(this._status) && // the "no-store" cache directive does not appear in request or response header fields, and
        !this._rescc["no-store"] && // the "private" response directive does not appear in the response, if the cache is shared, and
        (!this._isShared || !this._rescc.private) && // the Authorization header field does not appear in the request, if the cache is shared,
        (!this._isShared || this._noAuthorization || this._allowsStoringAuthenticated()) && // the response either:
        // contains an Expires header field, or
        (this._resHeaders.expires || // contains a max-age response directive, or
        // contains a s-maxage response directive and the cache is shared, or
        // contains a public response directive.
        this._rescc["max-age"] || this._isShared && this._rescc["s-maxage"] || this._rescc.public || // has a status code that is defined as cacheable by default
        statusCodeCacheableByDefault.has(this._status)));
      }
      /**
       * @returns {boolean} true if expiration is explicitly defined.
       */
      _hasExplicitExpiration() {
        return !!(this._isShared && this._rescc["s-maxage"] || this._rescc["max-age"] || this._resHeaders.expires);
      }
      /**
       * @param {HttpRequest} req - a request
       * @throws {Error} if the headers are missing.
       */
      _assertRequestHasHeaders(req) {
        if (!req || !req.headers) {
          throw Error("Request headers missing");
        }
      }
      /**
       * Checks if the request matches the cache and can be satisfied from the cache immediately,
       * without having to make a request to the server.
       *
       * This doesn't support `stale-while-revalidate`. See `evaluateRequest()` for a more complete solution.
       *
       * @param {HttpRequest} req - The new incoming HTTP request.
       * @returns {boolean} `true`` if the cached response used to construct this cache policy satisfies the request without revalidation.
       */
      satisfiesWithoutRevalidation(req) {
        const result = this.evaluateRequest(req);
        return !result.revalidation;
      }
      /**
       * @param {{headers: Record<string, string>, synchronous: boolean}|undefined} revalidation - Revalidation information, if any.
       * @returns {{response: HttpResponse, revalidation: {headers: Record<string, string>, synchronous: boolean}|undefined}} An object with a cached response headers and revalidation info.
       */
      _evaluateRequestHitResult(revalidation) {
        return {
          response: {
            headers: this.responseHeaders(),
            status: this._status
          },
          revalidation
        };
      }
      /**
       * @param {HttpRequest} request - new incoming
       * @param {boolean} synchronous - whether revalidation must be synchronous (not s-w-r).
       * @returns {{headers: Record<string, string>, synchronous: boolean}} An object with revalidation headers and a synchronous flag.
       */
      _evaluateRequestRevalidation(request, synchronous) {
        return {
          synchronous,
          headers: this.revalidationHeaders(request)
        };
      }
      /**
       * @param {HttpRequest} request - new incoming
       * @returns {{response: undefined, revalidation: {headers: Record<string, string>, synchronous: boolean}}} An object indicating no cached response and revalidation details.
       */
      _evaluateRequestMissResult(request) {
        return {
          response: void 0,
          revalidation: this._evaluateRequestRevalidation(request, true)
        };
      }
      /**
       * Checks if the given request matches this cache entry, and how the cache can be used to satisfy it. Returns an object with:
       *
       * ```
       * {
       *     // If defined, you must send a request to the server.
       *     revalidation: {
       *         headers: {}, // HTTP headers to use when sending the revalidation response
       *         // If true, you MUST wait for a response from the server before using the cache
       *         // If false, this is stale-while-revalidate. The cache is stale, but you can use it while you update it asynchronously.
       *         synchronous: bool,
       *     },
       *     // If defined, you can use this cached response.
       *     response: {
       *         headers: {}, // Updated cached HTTP headers you must use when responding to the client
       *     },
       * }
       * ```
       * @param {HttpRequest} req - new incoming HTTP request
       * @returns {{response: HttpResponse|undefined, revalidation: {headers: Record<string, string>, synchronous: boolean}|undefined}} An object containing keys:
       *   - revalidation: { headers: Record<string, string>, synchronous: boolean } Set if you should send this to the origin server
       *   - response: HttpResponse Set if you can respond to the client with these cached headers
       */
      evaluateRequest(req) {
        this._assertRequestHasHeaders(req);
        if (this._rescc["must-revalidate"]) {
          return this._evaluateRequestMissResult(req);
        }
        if (!this._requestMatches(req, false)) {
          return this._evaluateRequestMissResult(req);
        }
        const requestCC = parseCacheControl(req.headers["cache-control"]);
        if (requestCC["no-cache"] || /no-cache/.test(req.headers.pragma)) {
          return this._evaluateRequestMissResult(req);
        }
        if (requestCC["max-age"] && this.age() > toNumberOrZero(requestCC["max-age"])) {
          return this._evaluateRequestMissResult(req);
        }
        if (requestCC["min-fresh"] && this.maxAge() - this.age() < toNumberOrZero(requestCC["min-fresh"])) {
          return this._evaluateRequestMissResult(req);
        }
        if (this.stale()) {
          const allowsStaleWithoutRevalidation = "max-stale" in requestCC && (true === requestCC["max-stale"] || requestCC["max-stale"] > this.age() - this.maxAge());
          if (allowsStaleWithoutRevalidation) {
            return this._evaluateRequestHitResult(void 0);
          }
          if (this.useStaleWhileRevalidate()) {
            return this._evaluateRequestHitResult(this._evaluateRequestRevalidation(req, false));
          }
          return this._evaluateRequestMissResult(req);
        }
        return this._evaluateRequestHitResult(void 0);
      }
      /**
       * @param {HttpRequest} req - check if this is for the same cache entry
       * @param {boolean} allowHeadMethod - allow a HEAD method to match.
       * @returns {boolean} `true` if the request matches.
       */
      _requestMatches(req, allowHeadMethod) {
        return !!((!this._url || this._url === req.url) && this._host === req.headers.host && // the request method associated with the stored response allows it to be used for the presented request, and
        (!req.method || this._method === req.method || allowHeadMethod && "HEAD" === req.method) && // selecting header fields nominated by the stored response (if any) match those presented, and
        this._varyMatches(req));
      }
      /**
       * Determines whether storing authenticated responses is allowed.
       * @returns {boolean} `true` if allowed.
       */
      _allowsStoringAuthenticated() {
        return !!(this._rescc["must-revalidate"] || this._rescc.public || this._rescc["s-maxage"]);
      }
      /**
       * Checks whether the Vary header in the response matches the new request.
       * @param {HttpRequest} req - incoming HTTP request
       * @returns {boolean} `true` if the vary headers match.
       */
      _varyMatches(req) {
        if (!this._resHeaders.vary) {
          return true;
        }
        const fields = this._resHeaders.vary.trim().toLowerCase().split(/\s*,\s*/);
        for (const name of fields) {
          if (name === "*") {
            return false;
          }
          const newReq = Object.prototype.hasOwnProperty.call(
            req.headers,
            name
          ) && req.headers[name];
          const cachedReq = Object.prototype.hasOwnProperty.call(
            this._reqHeaders,
            name
          ) && this._reqHeaders[name];
          if (newReq !== cachedReq) {
            return false;
          }
        }
        return true;
      }
      /**
       * Creates a copy of the given headers without any hop-by-hop headers.
       * @param {Record<string, string>} inHeaders - old headers from the cached response
       * @returns {Record<string, string>} A new headers object without hop-by-hop headers.
       */
      _copyWithoutHopByHopHeaders(inHeaders) {
        const headers = {};
        for (const name in inHeaders) {
          if (hopByHopHeaders[name]) continue;
          headers[name] = inHeaders[name];
        }
        if (inHeaders.connection) {
          const tokens = inHeaders.connection.trim().split(/\s*,\s*/);
          for (const name of tokens) {
            delete headers[name];
          }
        }
        if (headers.warning) {
          const warnings = headers.warning.split(/,/).filter((warning) => {
            return !/^\s*1[0-9][0-9]/.test(warning);
          });
          if (!warnings.length) {
            delete headers.warning;
          } else {
            headers.warning = warnings.join(",").trim();
          }
        }
        return headers;
      }
      /**
       * Returns the response headers adjusted for serving the cached response.
       * Removes hop-by-hop headers and updates the Age and Date headers.
       * @returns {Record<string, string>} The adjusted response headers.
       */
      responseHeaders() {
        const headers = this._copyWithoutHopByHopHeaders(this._resHeaders);
        const age = this.age();
        if (age > 3600 * 24 && !this._hasExplicitExpiration() && this.maxAge() > 3600 * 24) {
          headers.warning = (headers.warning ? `${headers.warning}, ` : "") + '113 - "rfc7234 5.5.4"';
        }
        headers.age = `${Math.round(age)}`;
        headers.date = new Date(this.now()).toUTCString();
        return headers;
      }
      /**
       * Returns the status code of the cached response.
       * @returns {number} The response status code.
       */
      status() {
        return this._status;
      }
      /**
       * Returns the Date header value from the response or the current time if invalid.
       * @returns {number} Timestamp (in milliseconds) representing the Date header or response time.
       */
      date() {
        const serverDate = Date.parse(this._resHeaders.date);
        if (isFinite(serverDate)) {
          return serverDate;
        }
        return this._responseTime;
      }
      /**
       * Value of the Age header, in seconds, updated for the current time.
       * May be fractional.
       * @returns {number} The age in seconds.
       */
      age() {
        let age = this._ageValue();
        const residentTime = (this.now() - this._responseTime) / 1e3;
        return age + residentTime;
      }
      /**
       * @returns {number} The Age header value as a number.
       */
      _ageValue() {
        return toNumberOrZero(this._resHeaders.age);
      }
      /**
       * Possibly outdated value of applicable max-age (or heuristic equivalent) in seconds.
       * This counts since response's `Date`.
       *
       * For an up-to-date value, see `timeToLive()`.
       *
       * Returns the maximum age (freshness lifetime) of the response in seconds.
       * @returns {number} The max-age value in seconds.
       */
      maxAge() {
        if (!this.storable() || this._rescc["no-cache"]) {
          return 0;
        }
        if (this._isShared && (this._resHeaders["set-cookie"] && !this._rescc.public && !this._rescc.immutable)) {
          return 0;
        }
        if (this._resHeaders.vary === "*") {
          return 0;
        }
        if (this._isShared) {
          if (this._rescc["proxy-revalidate"]) {
            return 0;
          }
          if (this._rescc["s-maxage"]) {
            return toNumberOrZero(this._rescc["s-maxage"]);
          }
        }
        if (this._rescc["max-age"]) {
          return toNumberOrZero(this._rescc["max-age"]);
        }
        const defaultMinTtl = this._rescc.immutable ? this._immutableMinTtl : 0;
        const serverDate = this.date();
        if (this._resHeaders.expires) {
          const expires = Date.parse(this._resHeaders.expires);
          if (Number.isNaN(expires) || expires < serverDate) {
            return 0;
          }
          return Math.max(defaultMinTtl, (expires - serverDate) / 1e3);
        }
        if (this._resHeaders["last-modified"]) {
          const lastModified = Date.parse(this._resHeaders["last-modified"]);
          if (isFinite(lastModified) && serverDate > lastModified) {
            return Math.max(
              defaultMinTtl,
              (serverDate - lastModified) / 1e3 * this._cacheHeuristic
            );
          }
        }
        return defaultMinTtl;
      }
      /**
       * Remaining time this cache entry may be useful for, in *milliseconds*.
       * You can use this as an expiration time for your cache storage.
       *
       * Prefer this method over `maxAge()`, because it includes other factors like `age` and `stale-while-revalidate`.
       * @returns {number} Time-to-live in milliseconds.
       */
      timeToLive() {
        const age = this.maxAge() - this.age();
        const staleIfErrorAge = age + toNumberOrZero(this._rescc["stale-if-error"]);
        const staleWhileRevalidateAge = age + toNumberOrZero(this._rescc["stale-while-revalidate"]);
        return Math.round(Math.max(0, age, staleIfErrorAge, staleWhileRevalidateAge) * 1e3);
      }
      /**
       * If true, this cache entry is past its expiration date.
       * Note that stale cache may be useful sometimes, see `evaluateRequest()`.
       * @returns {boolean} `false` doesn't mean it's fresh nor usable
       */
      stale() {
        return this.maxAge() <= this.age();
      }
      /**
       * @returns {boolean} `true` if `stale-if-error` condition allows use of a stale response.
       */
      _useStaleIfError() {
        return this.maxAge() + toNumberOrZero(this._rescc["stale-if-error"]) > this.age();
      }
      /** See `evaluateRequest()` for a more complete solution
       * @returns {boolean} `true` if `stale-while-revalidate` is currently allowed.
       */
      useStaleWhileRevalidate() {
        const swr = toNumberOrZero(this._rescc["stale-while-revalidate"]);
        return swr > 0 && this.maxAge() + swr > this.age();
      }
      /**
       * Creates a `CachePolicy` instance from a serialized object.
       * @param {Object} obj - The serialized object.
       * @returns {CachePolicy} A new CachePolicy instance.
       */
      static fromObject(obj) {
        return new this(void 0, void 0, { _fromObject: obj });
      }
      /**
       * @param {any} obj - The serialized object.
       * @throws {Error} If already initialized or if the object is invalid.
       */
      _fromObject(obj) {
        if (this._responseTime) throw Error("Reinitialized");
        if (!obj || obj.v !== 1) throw Error("Invalid serialization");
        this._responseTime = obj.t;
        this._isShared = obj.sh;
        this._cacheHeuristic = obj.ch;
        this._immutableMinTtl = obj.imm !== void 0 ? obj.imm : 24 * 3600 * 1e3;
        this._ignoreCargoCult = !!obj.icc;
        this._status = obj.st;
        this._resHeaders = obj.resh;
        this._rescc = obj.rescc;
        this._method = obj.m;
        this._url = obj.u;
        this._host = obj.h;
        this._noAuthorization = obj.a;
        this._reqHeaders = obj.reqh;
        this._reqcc = obj.reqcc;
      }
      /**
       * Serializes the `CachePolicy` instance into a JSON-serializable object.
       * @returns {Object} The serialized object.
       */
      toObject() {
        return {
          v: 1,
          t: this._responseTime,
          sh: this._isShared,
          ch: this._cacheHeuristic,
          imm: this._immutableMinTtl,
          icc: this._ignoreCargoCult,
          st: this._status,
          resh: this._resHeaders,
          rescc: this._rescc,
          m: this._method,
          u: this._url,
          h: this._host,
          a: this._noAuthorization,
          reqh: this._reqHeaders,
          reqcc: this._reqcc
        };
      }
      /**
       * Headers for sending to the origin server to revalidate stale response.
       * Allows server to return 304 to allow reuse of the previous response.
       *
       * Hop by hop headers are always stripped.
       * Revalidation headers may be added or removed, depending on request.
       * @param {HttpRequest} incomingReq - The incoming HTTP request.
       * @returns {Record<string, string>} The headers for the revalidation request.
       */
      revalidationHeaders(incomingReq) {
        this._assertRequestHasHeaders(incomingReq);
        const headers = this._copyWithoutHopByHopHeaders(incomingReq.headers);
        delete headers["if-range"];
        if (!this._requestMatches(incomingReq, true) || !this.storable()) {
          delete headers["if-none-match"];
          delete headers["if-modified-since"];
          return headers;
        }
        if (this._resHeaders.etag) {
          headers["if-none-match"] = headers["if-none-match"] ? `${headers["if-none-match"]}, ${this._resHeaders.etag}` : this._resHeaders.etag;
        }
        const forbidsWeakValidators = headers["accept-ranges"] || headers["if-match"] || headers["if-unmodified-since"] || this._method && this._method != "GET";
        if (forbidsWeakValidators) {
          delete headers["if-modified-since"];
          if (headers["if-none-match"]) {
            const etags = headers["if-none-match"].split(/,/).filter((etag) => {
              return !/^\s*W\//.test(etag);
            });
            if (!etags.length) {
              delete headers["if-none-match"];
            } else {
              headers["if-none-match"] = etags.join(",").trim();
            }
          }
        } else if (this._resHeaders["last-modified"] && !headers["if-modified-since"]) {
          headers["if-modified-since"] = this._resHeaders["last-modified"];
        }
        return headers;
      }
      /**
       * Creates new CachePolicy with information combined from the previews response,
       * and the new revalidation response.
       *
       * Returns {policy, modified} where modified is a boolean indicating
       * whether the response body has been modified, and old cached body can't be used.
       *
       * @param {HttpRequest} request - The latest HTTP request asking for the cached entry.
       * @param {HttpResponse} response - The latest revalidation HTTP response from the origin server.
       * @returns {{policy: CachePolicy, modified: boolean, matches: boolean}} The updated policy and modification status.
       * @throws {Error} If the response headers are missing.
       */
      revalidatedPolicy(request, response) {
        this._assertRequestHasHeaders(request);
        if (this._useStaleIfError() && isErrorResponse(response)) {
          return {
            policy: this,
            modified: false,
            matches: true
          };
        }
        if (!response || !response.headers) {
          throw Error("Response headers missing");
        }
        let matches = false;
        if (response.status !== void 0 && response.status != 304) {
          matches = false;
        } else if (response.headers.etag && !/^\s*W\//.test(response.headers.etag)) {
          matches = this._resHeaders.etag && this._resHeaders.etag.replace(/^\s*W\//, "") === response.headers.etag;
        } else if (this._resHeaders.etag && response.headers.etag) {
          matches = this._resHeaders.etag.replace(/^\s*W\//, "") === response.headers.etag.replace(/^\s*W\//, "");
        } else if (this._resHeaders["last-modified"]) {
          matches = this._resHeaders["last-modified"] === response.headers["last-modified"];
        } else {
          if (!this._resHeaders.etag && !this._resHeaders["last-modified"] && !response.headers.etag && !response.headers["last-modified"]) {
            matches = true;
          }
        }
        const optionsCopy = {
          shared: this._isShared,
          cacheHeuristic: this._cacheHeuristic,
          immutableMinTimeToLive: this._immutableMinTtl,
          ignoreCargoCult: this._ignoreCargoCult
        };
        if (!matches) {
          return {
            policy: new this.constructor(request, response, optionsCopy),
            // Client receiving 304 without body, even if it's invalid/mismatched has no option
            // but to reuse a cached body. We don't have a good way to tell clients to do
            // error recovery in such case.
            modified: response.status != 304,
            matches: false
          };
        }
        const headers = {};
        for (const k in this._resHeaders) {
          headers[k] = k in response.headers && !excludedFromRevalidationUpdate[k] ? response.headers[k] : this._resHeaders[k];
        }
        const newResponse = Object.assign({}, response, {
          status: this._status,
          method: this._method,
          headers
        });
        return {
          policy: new this.constructor(request, newResponse, optionsCopy),
          modified: false,
          matches: true
        };
      }
    };
  }
});

// node_modules/http2-wrapper/node_modules/quick-lru/index.js
var require_quick_lru = __commonJS({
  "node_modules/http2-wrapper/node_modules/quick-lru/index.js"(exports2, module2) {
    "use strict";
    var QuickLRU2 = class {
      static {
        __name(this, "QuickLRU");
      }
      constructor(options = {}) {
        if (!(options.maxSize && options.maxSize > 0)) {
          throw new TypeError("`maxSize` must be a number greater than 0");
        }
        this.maxSize = options.maxSize;
        this.onEviction = options.onEviction;
        this.cache = /* @__PURE__ */ new Map();
        this.oldCache = /* @__PURE__ */ new Map();
        this._size = 0;
      }
      _set(key, value) {
        this.cache.set(key, value);
        this._size++;
        if (this._size >= this.maxSize) {
          this._size = 0;
          if (typeof this.onEviction === "function") {
            for (const [key2, value2] of this.oldCache.entries()) {
              this.onEviction(key2, value2);
            }
          }
          this.oldCache = this.cache;
          this.cache = /* @__PURE__ */ new Map();
        }
      }
      get(key) {
        if (this.cache.has(key)) {
          return this.cache.get(key);
        }
        if (this.oldCache.has(key)) {
          const value = this.oldCache.get(key);
          this.oldCache.delete(key);
          this._set(key, value);
          return value;
        }
      }
      set(key, value) {
        if (this.cache.has(key)) {
          this.cache.set(key, value);
        } else {
          this._set(key, value);
        }
        return this;
      }
      has(key) {
        return this.cache.has(key) || this.oldCache.has(key);
      }
      peek(key) {
        if (this.cache.has(key)) {
          return this.cache.get(key);
        }
        if (this.oldCache.has(key)) {
          return this.oldCache.get(key);
        }
      }
      delete(key) {
        const deleted = this.cache.delete(key);
        if (deleted) {
          this._size--;
        }
        return this.oldCache.delete(key) || deleted;
      }
      clear() {
        this.cache.clear();
        this.oldCache.clear();
        this._size = 0;
      }
      *keys() {
        for (const [key] of this) {
          yield key;
        }
      }
      *values() {
        for (const [, value] of this) {
          yield value;
        }
      }
      *[Symbol.iterator]() {
        for (const item of this.cache) {
          yield item;
        }
        for (const item of this.oldCache) {
          const [key] = item;
          if (!this.cache.has(key)) {
            yield item;
          }
        }
      }
      get size() {
        let oldCacheSize = 0;
        for (const key of this.oldCache.keys()) {
          if (!this.cache.has(key)) {
            oldCacheSize++;
          }
        }
        return Math.min(this._size + oldCacheSize, this.maxSize);
      }
    };
    module2.exports = QuickLRU2;
  }
});

// node_modules/http2-wrapper/source/utils/delay-async-destroy.js
var require_delay_async_destroy = __commonJS({
  "node_modules/http2-wrapper/source/utils/delay-async-destroy.js"(exports2, module2) {
    "use strict";
    module2.exports = (stream2) => {
      if (stream2.listenerCount("error") !== 0) {
        return stream2;
      }
      stream2.__destroy = stream2._destroy;
      stream2._destroy = (...args) => {
        const callback = args.pop();
        stream2.__destroy(...args, async (error) => {
          await Promise.resolve();
          callback(error);
        });
      };
      const onError = /* @__PURE__ */ __name((error) => {
        Promise.resolve().then(() => {
          stream2.emit("error", error);
        });
      }, "onError");
      stream2.once("error", onError);
      Promise.resolve().then(() => {
        stream2.off("error", onError);
      });
      return stream2;
    };
  }
});

// node_modules/http2-wrapper/source/agent.js
var require_agent = __commonJS({
  "node_modules/http2-wrapper/source/agent.js"(exports2, module2) {
    "use strict";
    var { isIP } = require("net");
    var { URL: URL8 } = require("url");
    var EventEmitter3 = require("events");
    var tls3 = require("tls");
    var http24 = require("http2");
    var QuickLRU2 = require_quick_lru();
    var delayAsyncDestroy = require_delay_async_destroy();
    var kCurrentStreamCount = /* @__PURE__ */ Symbol("currentStreamCount");
    var kRequest = /* @__PURE__ */ Symbol("request");
    var kOriginSet = /* @__PURE__ */ Symbol("cachedOriginSet");
    var kGracefullyClosing = /* @__PURE__ */ Symbol("gracefullyClosing");
    var kLength = /* @__PURE__ */ Symbol("length");
    var nameKeys = [
      // Not an Agent option actually
      "createConnection",
      // `http2.connect()` options
      "maxDeflateDynamicTableSize",
      "maxSettings",
      "maxSessionMemory",
      "maxHeaderListPairs",
      "maxOutstandingPings",
      "maxReservedRemoteStreams",
      "maxSendHeaderBlockLength",
      "paddingStrategy",
      "peerMaxConcurrentStreams",
      "settings",
      // `tls.connect()` source options
      "family",
      "localAddress",
      "rejectUnauthorized",
      // `tls.connect()` secure context options
      "pskCallback",
      "minDHSize",
      // `tls.connect()` destination options
      // - `servername` is automatically validated, skip it
      // - `host` and `port` just describe the destination server,
      "path",
      "socket",
      // `tls.createSecureContext()` options
      "ca",
      "cert",
      "sigalgs",
      "ciphers",
      "clientCertEngine",
      "crl",
      "dhparam",
      "ecdhCurve",
      "honorCipherOrder",
      "key",
      "privateKeyEngine",
      "privateKeyIdentifier",
      "maxVersion",
      "minVersion",
      "pfx",
      "secureOptions",
      "secureProtocol",
      "sessionIdContext",
      "ticketKeys"
    ];
    var getSortedIndex = /* @__PURE__ */ __name((array, value, compare) => {
      let low = 0;
      let high = array.length;
      while (low < high) {
        const mid = low + high >>> 1;
        if (compare(array[mid], value)) {
          low = mid + 1;
        } else {
          high = mid;
        }
      }
      return low;
    }, "getSortedIndex");
    var compareSessions = /* @__PURE__ */ __name((a2, b) => a2.remoteSettings.maxConcurrentStreams > b.remoteSettings.maxConcurrentStreams, "compareSessions");
    var closeCoveredSessions = /* @__PURE__ */ __name((where, session) => {
      for (let index = 0; index < where.length; index++) {
        const coveredSession = where[index];
        if (
          // Unfortunately `.every()` returns true for an empty array
          coveredSession[kOriginSet].length > 0 && coveredSession[kOriginSet].length < session[kOriginSet].length && coveredSession[kOriginSet].every((origin) => session[kOriginSet].includes(origin)) && coveredSession[kCurrentStreamCount] + session[kCurrentStreamCount] <= session.remoteSettings.maxConcurrentStreams
        ) {
          gracefullyClose(coveredSession);
        }
      }
    }, "closeCoveredSessions");
    var closeSessionIfCovered = /* @__PURE__ */ __name((where, coveredSession) => {
      for (let index = 0; index < where.length; index++) {
        const session = where[index];
        if (coveredSession[kOriginSet].length > 0 && coveredSession[kOriginSet].length < session[kOriginSet].length && coveredSession[kOriginSet].every((origin) => session[kOriginSet].includes(origin)) && coveredSession[kCurrentStreamCount] + session[kCurrentStreamCount] <= session.remoteSettings.maxConcurrentStreams) {
          gracefullyClose(coveredSession);
          return true;
        }
      }
      return false;
    }, "closeSessionIfCovered");
    var gracefullyClose = /* @__PURE__ */ __name((session) => {
      session[kGracefullyClosing] = true;
      if (session[kCurrentStreamCount] === 0) {
        session.close();
      }
    }, "gracefullyClose");
    var Agent2 = class _Agent extends EventEmitter3 {
      static {
        __name(this, "Agent");
      }
      constructor({ timeout = 0, maxSessions = Number.POSITIVE_INFINITY, maxEmptySessions = 10, maxCachedTlsSessions = 100 } = {}) {
        super();
        this.sessions = {};
        this.queue = {};
        this.timeout = timeout;
        this.maxSessions = maxSessions;
        this.maxEmptySessions = maxEmptySessions;
        this._emptySessionCount = 0;
        this._sessionCount = 0;
        this.settings = {
          enablePush: false,
          initialWindowSize: 1024 * 1024 * 32
          // 32MB, see https://github.com/nodejs/node/issues/38426
        };
        this.tlsSessionCache = new QuickLRU2({ maxSize: maxCachedTlsSessions });
      }
      get protocol() {
        return "https:";
      }
      normalizeOptions(options) {
        let normalized = "";
        for (let index = 0; index < nameKeys.length; index++) {
          const key = nameKeys[index];
          normalized += ":";
          if (options && options[key] !== void 0) {
            normalized += options[key];
          }
        }
        return normalized;
      }
      _processQueue() {
        if (this._sessionCount >= this.maxSessions) {
          this.closeEmptySessions(this.maxSessions - this._sessionCount + 1);
          return;
        }
        for (const normalizedOptions in this.queue) {
          for (const normalizedOrigin in this.queue[normalizedOptions]) {
            const item = this.queue[normalizedOptions][normalizedOrigin];
            if (!item.completed) {
              item.completed = true;
              item();
            }
          }
        }
      }
      _isBetterSession(thisStreamCount, thatStreamCount) {
        return thisStreamCount > thatStreamCount;
      }
      _accept(session, listeners, normalizedOrigin, options) {
        let index = 0;
        while (index < listeners.length && session[kCurrentStreamCount] < session.remoteSettings.maxConcurrentStreams) {
          listeners[index].resolve(session);
          index++;
        }
        listeners.splice(0, index);
        if (listeners.length > 0) {
          this.getSession(normalizedOrigin, options, listeners);
          listeners.length = 0;
        }
      }
      getSession(origin, options, listeners) {
        return new Promise((resolve, reject) => {
          if (Array.isArray(listeners) && listeners.length > 0) {
            listeners = [...listeners];
            resolve();
          } else {
            listeners = [{ resolve, reject }];
          }
          try {
            if (typeof origin === "string") {
              origin = new URL8(origin);
            } else if (!(origin instanceof URL8)) {
              throw new TypeError("The `origin` argument needs to be a string or an URL object");
            }
            if (options) {
              const { servername } = options;
              const { hostname } = origin;
              if (servername && hostname !== servername) {
                throw new Error(`Origin ${hostname} differs from servername ${servername}`);
              }
            }
          } catch (error) {
            for (let index = 0; index < listeners.length; index++) {
              listeners[index].reject(error);
            }
            return;
          }
          const normalizedOptions = this.normalizeOptions(options);
          const normalizedOrigin = origin.origin;
          if (normalizedOptions in this.sessions) {
            const sessions = this.sessions[normalizedOptions];
            let maxConcurrentStreams = -1;
            let currentStreamsCount = -1;
            let optimalSession;
            for (let index = 0; index < sessions.length; index++) {
              const session = sessions[index];
              const sessionMaxConcurrentStreams = session.remoteSettings.maxConcurrentStreams;
              if (sessionMaxConcurrentStreams < maxConcurrentStreams) {
                break;
              }
              if (!session[kOriginSet].includes(normalizedOrigin)) {
                continue;
              }
              const sessionCurrentStreamsCount = session[kCurrentStreamCount];
              if (sessionCurrentStreamsCount >= sessionMaxConcurrentStreams || session[kGracefullyClosing] || session.destroyed) {
                continue;
              }
              if (!optimalSession) {
                maxConcurrentStreams = sessionMaxConcurrentStreams;
              }
              if (this._isBetterSession(sessionCurrentStreamsCount, currentStreamsCount)) {
                optimalSession = session;
                currentStreamsCount = sessionCurrentStreamsCount;
              }
            }
            if (optimalSession) {
              this._accept(optimalSession, listeners, normalizedOrigin, options);
              return;
            }
          }
          if (normalizedOptions in this.queue) {
            if (normalizedOrigin in this.queue[normalizedOptions]) {
              this.queue[normalizedOptions][normalizedOrigin].listeners.push(...listeners);
              return;
            }
          } else {
            this.queue[normalizedOptions] = {
              [kLength]: 0
            };
          }
          const removeFromQueue = /* @__PURE__ */ __name(() => {
            if (normalizedOptions in this.queue && this.queue[normalizedOptions][normalizedOrigin] === entry) {
              delete this.queue[normalizedOptions][normalizedOrigin];
              if (--this.queue[normalizedOptions][kLength] === 0) {
                delete this.queue[normalizedOptions];
              }
            }
          }, "removeFromQueue");
          const entry = /* @__PURE__ */ __name(async () => {
            this._sessionCount++;
            const name = `${normalizedOrigin}:${normalizedOptions}`;
            let receivedSettings = false;
            let socket;
            try {
              const computedOptions = { ...options };
              if (computedOptions.settings === void 0) {
                computedOptions.settings = this.settings;
              }
              if (computedOptions.session === void 0) {
                computedOptions.session = this.tlsSessionCache.get(name);
              }
              const createConnection = computedOptions.createConnection || this.createConnection;
              let error;
              socket = await createConnection.call(this, origin, computedOptions);
              socket.once("error", (e) => {
                error = e;
              });
              computedOptions.createConnection = () => {
                if (error !== void 0) {
                  throw error;
                }
                return socket;
              };
              const session = http24.connect(origin, computedOptions);
              session[kCurrentStreamCount] = 0;
              session[kGracefullyClosing] = false;
              const getOriginSet = /* @__PURE__ */ __name(() => {
                const { socket: socket2 } = session;
                let originSet;
                if (socket2.servername === false) {
                  socket2.servername = socket2.remoteAddress;
                  originSet = session.originSet;
                  socket2.servername = false;
                } else {
                  originSet = session.originSet;
                }
                const cert = socket2.getPeerX509Certificate?.();
                if (!cert) {
                  let hostname = socket2.servername;
                  if (hostname === null || hostname === false) {
                    if (socket2.remoteFamily === "IPv6") {
                      hostname = `[${socket2.remoteAddress}]`;
                    } else {
                      hostname = socket2.remoteAddress;
                    }
                  }
                  let origin2 = `https://${hostname}`;
                  if (socket2.remotePort !== null && socket2.remotePort !== void 0) {
                    origin2 += `:${socket2.remotePort}`;
                  }
                  const parsed = URL8.parse(origin2);
                  if (parsed !== null) {
                    return [parsed.origin];
                  }
                  return [];
                }
                return originSet.filter((origin2) => {
                  if (origin2.startsWith("https://")) {
                    origin2 = origin2.slice("https://".length);
                  }
                  const colon = origin2.indexOf(":");
                  if (colon !== -1) {
                    origin2 = origin2.slice(0, colon);
                  }
                  if (origin2[0] === "[") {
                    origin2 = origin2.slice(1, -1);
                  }
                  if (isIP(origin2)) {
                    return cert.checkIP(origin2) !== void 0;
                  } else {
                    return cert.checkHost(origin2) !== void 0;
                  }
                });
              }, "getOriginSet");
              const isFree = /* @__PURE__ */ __name(() => session[kCurrentStreamCount] < session.remoteSettings.maxConcurrentStreams, "isFree");
              session.socket.once("session", (tlsSession) => {
                this.tlsSessionCache.set(name, tlsSession);
              });
              session.once("error", (error2) => {
                for (let index = 0; index < listeners.length; index++) {
                  listeners[index].reject(error2);
                }
                this.tlsSessionCache.delete(name);
              });
              session.setTimeout(this.timeout, () => {
                session.destroy();
              });
              session.once("close", () => {
                this._sessionCount--;
                if (receivedSettings) {
                  this._emptySessionCount--;
                  const where = this.sessions[normalizedOptions];
                  if (where.length === 1) {
                    delete this.sessions[normalizedOptions];
                  } else {
                    where.splice(where.indexOf(session), 1);
                  }
                } else {
                  removeFromQueue();
                  const error2 = new Error("Session closed without receiving a SETTINGS frame");
                  error2.code = "HTTP2WRAPPER_NOSETTINGS";
                  for (let index = 0; index < listeners.length; index++) {
                    listeners[index].reject(error2);
                  }
                }
                this._processQueue();
              });
              const processListeners = /* @__PURE__ */ __name(() => {
                const queue = this.queue[normalizedOptions];
                if (!queue) {
                  return;
                }
                const originSet = session[kOriginSet];
                for (let index = 0; index < originSet.length; index++) {
                  const origin2 = originSet[index];
                  if (origin2 in queue) {
                    const { listeners: listeners2, completed } = queue[origin2];
                    let index2 = 0;
                    while (index2 < listeners2.length && isFree()) {
                      listeners2[index2].resolve(session);
                      index2++;
                    }
                    queue[origin2].listeners.splice(0, index2);
                    if (queue[origin2].listeners.length === 0 && !completed) {
                      delete queue[origin2];
                      if (--queue[kLength] === 0) {
                        delete this.queue[normalizedOptions];
                        break;
                      }
                    }
                    if (!isFree()) {
                      break;
                    }
                  }
                }
              }, "processListeners");
              session.on("origin", () => {
                session[kOriginSet] = getOriginSet() || [];
                session[kGracefullyClosing] = false;
                closeSessionIfCovered(this.sessions[normalizedOptions], session);
                if (session[kGracefullyClosing] || !isFree()) {
                  return;
                }
                processListeners();
                if (!isFree()) {
                  return;
                }
                closeCoveredSessions(this.sessions[normalizedOptions], session);
              });
              session.once("remoteSettings", () => {
                if (entry.destroyed) {
                  const error2 = new Error("Agent has been destroyed");
                  for (let index = 0; index < listeners.length; index++) {
                    listeners[index].reject(error2);
                  }
                  session.destroy();
                  return;
                }
                if (session.setLocalWindowSize) {
                  session.setLocalWindowSize(1024 * 1024 * 4);
                }
                session[kOriginSet] = getOriginSet() || [];
                if (session.socket.encrypted) {
                  const mainOrigin = session[kOriginSet][0];
                  if (mainOrigin !== normalizedOrigin) {
                    const error2 = new Error(`Requested origin ${normalizedOrigin} does not match server ${mainOrigin}`);
                    for (let index = 0; index < listeners.length; index++) {
                      listeners[index].reject(error2);
                    }
                    session.destroy();
                    return;
                  }
                }
                removeFromQueue();
                {
                  const where = this.sessions;
                  if (normalizedOptions in where) {
                    const sessions = where[normalizedOptions];
                    sessions.splice(getSortedIndex(sessions, session, compareSessions), 0, session);
                  } else {
                    where[normalizedOptions] = [session];
                  }
                }
                receivedSettings = true;
                this._emptySessionCount++;
                this.emit("session", session);
                this._accept(session, listeners, normalizedOrigin, options);
                if (session[kCurrentStreamCount] === 0 && this._emptySessionCount > this.maxEmptySessions) {
                  this.closeEmptySessions(this._emptySessionCount - this.maxEmptySessions);
                }
                session.on("remoteSettings", () => {
                  if (!isFree()) {
                    return;
                  }
                  processListeners();
                  if (!isFree()) {
                    return;
                  }
                  closeCoveredSessions(this.sessions[normalizedOptions], session);
                });
              });
              session[kRequest] = session.request;
              session.request = (headers, streamOptions) => {
                if (session[kGracefullyClosing]) {
                  throw new Error("The session is gracefully closing. No new streams are allowed.");
                }
                const stream2 = session[kRequest](headers, streamOptions);
                session.ref();
                if (session[kCurrentStreamCount]++ === 0) {
                  this._emptySessionCount--;
                }
                stream2.once("close", () => {
                  if (--session[kCurrentStreamCount] === 0) {
                    this._emptySessionCount++;
                    session.unref();
                    if (this._emptySessionCount > this.maxEmptySessions || session[kGracefullyClosing]) {
                      session.close();
                      return;
                    }
                  }
                  if (session.destroyed || session.closed) {
                    return;
                  }
                  if (isFree() && !closeSessionIfCovered(this.sessions[normalizedOptions], session)) {
                    closeCoveredSessions(this.sessions[normalizedOptions], session);
                    processListeners();
                    if (session[kCurrentStreamCount] === 0) {
                      this._processQueue();
                    }
                  }
                });
                return stream2;
              };
            } catch (error) {
              removeFromQueue();
              this._sessionCount--;
              for (let index = 0; index < listeners.length; index++) {
                listeners[index].reject(error);
              }
            }
          }, "entry");
          entry.listeners = listeners;
          entry.completed = false;
          entry.destroyed = false;
          this.queue[normalizedOptions][normalizedOrigin] = entry;
          this.queue[normalizedOptions][kLength]++;
          this._processQueue();
        });
      }
      request(origin, options, headers, streamOptions) {
        return new Promise((resolve, reject) => {
          this.getSession(origin, options, [{
            reject,
            resolve: /* @__PURE__ */ __name((session) => {
              try {
                const stream2 = session.request(headers, streamOptions);
                delayAsyncDestroy(stream2);
                resolve(stream2);
              } catch (error) {
                reject(error);
              }
            }, "resolve")
          }]);
        });
      }
      async createConnection(origin, options) {
        return _Agent.connect(origin, options);
      }
      static connect(origin, options) {
        options.ALPNProtocols = ["h2"];
        const port = origin.port || 443;
        let host = origin.hostname;
        if (host[0] === "[") {
          host = host.slice(1, -1);
        }
        if (typeof options.servername === "undefined") {
          options.servername = host;
        }
        const socket = tls3.connect(port, host, options);
        if (options.socket) {
          socket._peername = {
            family: void 0,
            address: void 0,
            port
          };
        }
        return delayAsyncDestroy(socket);
      }
      closeEmptySessions(maxCount = Number.POSITIVE_INFINITY) {
        let closedCount = 0;
        const { sessions } = this;
        for (const key in sessions) {
          const thisSessions = sessions[key];
          for (let index = 0; index < thisSessions.length; index++) {
            const session = thisSessions[index];
            if (session[kCurrentStreamCount] === 0) {
              closedCount++;
              session.close();
              if (closedCount >= maxCount) {
                return closedCount;
              }
            }
          }
        }
        return closedCount;
      }
      destroy(reason) {
        const { sessions, queue } = this;
        for (const key in sessions) {
          const thisSessions = sessions[key];
          for (let index = 0; index < thisSessions.length; index++) {
            thisSessions[index].destroy(reason);
          }
        }
        for (const normalizedOptions in queue) {
          const entries2 = queue[normalizedOptions];
          for (const normalizedOrigin in entries2) {
            entries2[normalizedOrigin].destroyed = true;
          }
        }
        this.queue = {};
        this.tlsSessionCache.clear();
      }
      get emptySessionCount() {
        return this._emptySessionCount;
      }
      get pendingSessionCount() {
        return this._sessionCount - this._emptySessionCount;
      }
      get sessionCount() {
        return this._sessionCount;
      }
    };
    Agent2.kCurrentStreamCount = kCurrentStreamCount;
    Agent2.kGracefullyClosing = kGracefullyClosing;
    module2.exports = {
      Agent: Agent2,
      globalAgent: new Agent2()
    };
  }
});

// node_modules/http2-wrapper/source/incoming-message.js
var require_incoming_message = __commonJS({
  "node_modules/http2-wrapper/source/incoming-message.js"(exports2, module2) {
    "use strict";
    var { Readable } = require("stream");
    var IncomingMessage = class extends Readable {
      static {
        __name(this, "IncomingMessage");
      }
      constructor(socket, highWaterMark) {
        super({
          emitClose: false,
          autoDestroy: true,
          highWaterMark
        });
        this.statusCode = null;
        this.statusMessage = "";
        this.httpVersion = "2.0";
        this.httpVersionMajor = 2;
        this.httpVersionMinor = 0;
        this.headers = {};
        this.trailers = {};
        this.req = null;
        this.aborted = false;
        this.complete = false;
        this.upgrade = null;
        this.rawHeaders = [];
        this.rawTrailers = [];
        this.socket = socket;
        this._dumped = false;
      }
      get connection() {
        return this.socket;
      }
      set connection(value) {
        this.socket = value;
      }
      _destroy(error, callback) {
        if (!this.readableEnded) {
          this.aborted = true;
        }
        callback();
        this.req._request.destroy(error);
      }
      setTimeout(ms, callback) {
        this.req.setTimeout(ms, callback);
        return this;
      }
      _dump() {
        if (!this._dumped) {
          this._dumped = true;
          this.removeAllListeners("data");
          this.resume();
        }
      }
      _read() {
        if (this.req) {
          this.req._request.resume();
        }
      }
    };
    module2.exports = IncomingMessage;
  }
});

// node_modules/http2-wrapper/source/utils/proxy-events.js
var require_proxy_events = __commonJS({
  "node_modules/http2-wrapper/source/utils/proxy-events.js"(exports2, module2) {
    "use strict";
    module2.exports = (from, to, events) => {
      for (const event of events) {
        from.on(event, (...args) => to.emit(event, ...args));
      }
    };
  }
});

// node_modules/http2-wrapper/source/utils/errors.js
var require_errors = __commonJS({
  "node_modules/http2-wrapper/source/utils/errors.js"(exports2, module2) {
    "use strict";
    var makeError = /* @__PURE__ */ __name((Base, key, getMessage) => {
      module2.exports[key] = class NodeError extends Base {
        static {
          __name(this, "NodeError");
        }
        constructor(...args) {
          super(typeof getMessage === "string" ? getMessage : getMessage(args));
          this.name = `${super.name} [${key}]`;
          this.code = key;
        }
      };
    }, "makeError");
    makeError(TypeError, "ERR_INVALID_ARG_TYPE", (args) => {
      const type = args[0].includes(".") ? "property" : "argument";
      let valid = args[1];
      const isManyTypes = Array.isArray(valid);
      if (isManyTypes) {
        valid = `${valid.slice(0, -1).join(", ")} or ${valid.slice(-1)}`;
      }
      return `The "${args[0]}" ${type} must be ${isManyTypes ? "one of" : "of"} type ${valid}. Received ${typeof args[2]}`;
    });
    makeError(
      TypeError,
      "ERR_INVALID_PROTOCOL",
      (args) => `Protocol "${args[0]}" not supported. Expected "${args[1]}"`
    );
    makeError(
      Error,
      "ERR_HTTP_HEADERS_SENT",
      (args) => `Cannot ${args[0]} headers after they are sent to the client`
    );
    makeError(
      TypeError,
      "ERR_INVALID_HTTP_TOKEN",
      (args) => `${args[0]} must be a valid HTTP token [${args[1]}]`
    );
    makeError(
      TypeError,
      "ERR_HTTP_INVALID_HEADER_VALUE",
      (args) => `Invalid value "${args[0]} for header "${args[1]}"`
    );
    makeError(
      TypeError,
      "ERR_INVALID_CHAR",
      (args) => `Invalid character in ${args[0]} [${args[1]}]`
    );
    makeError(
      Error,
      "ERR_HTTP2_NO_SOCKET_MANIPULATION",
      "HTTP/2 sockets should not be directly manipulated (e.g. read and written)"
    );
  }
});

// node_modules/http2-wrapper/source/utils/is-request-pseudo-header.js
var require_is_request_pseudo_header = __commonJS({
  "node_modules/http2-wrapper/source/utils/is-request-pseudo-header.js"(exports2, module2) {
    "use strict";
    module2.exports = (header) => {
      switch (header) {
        case ":method":
        case ":scheme":
        case ":authority":
        case ":path":
          return true;
        default:
          return false;
      }
    };
  }
});

// node_modules/http2-wrapper/source/utils/validate-header-name.js
var require_validate_header_name = __commonJS({
  "node_modules/http2-wrapper/source/utils/validate-header-name.js"(exports2, module2) {
    "use strict";
    var { ERR_INVALID_HTTP_TOKEN } = require_errors();
    var isRequestPseudoHeader = require_is_request_pseudo_header();
    var isValidHttpToken = /^[\^`\-\w!#$%&*+.|~]+$/;
    module2.exports = (name) => {
      if (typeof name !== "string" || !isValidHttpToken.test(name) && !isRequestPseudoHeader(name)) {
        throw new ERR_INVALID_HTTP_TOKEN("Header name", name);
      }
    };
  }
});

// node_modules/http2-wrapper/source/utils/validate-header-value.js
var require_validate_header_value = __commonJS({
  "node_modules/http2-wrapper/source/utils/validate-header-value.js"(exports2, module2) {
    "use strict";
    var {
      ERR_HTTP_INVALID_HEADER_VALUE,
      ERR_INVALID_CHAR
    } = require_errors();
    var isInvalidHeaderValue = /[^\t\u0020-\u007E\u0080-\u00FF]/;
    module2.exports = (name, value) => {
      if (typeof value === "undefined") {
        throw new ERR_HTTP_INVALID_HEADER_VALUE(value, name);
      }
      if (isInvalidHeaderValue.test(value)) {
        throw new ERR_INVALID_CHAR("header content", name);
      }
    };
  }
});

// node_modules/http2-wrapper/source/utils/proxy-socket-handler.js
var require_proxy_socket_handler = __commonJS({
  "node_modules/http2-wrapper/source/utils/proxy-socket-handler.js"(exports2, module2) {
    "use strict";
    var { ERR_HTTP2_NO_SOCKET_MANIPULATION } = require_errors();
    var proxySocketHandler = {
      has(stream2, property) {
        const reference = stream2.session === void 0 ? stream2 : stream2.session.socket;
        return property in stream2 || property in reference;
      },
      get(stream2, property) {
        switch (property) {
          case "on":
          case "once":
          case "end":
          case "emit":
          case "destroy":
            return stream2[property].bind(stream2);
          case "writable":
          case "destroyed":
            return stream2[property];
          case "readable":
            if (stream2.destroyed) {
              return false;
            }
            return stream2.readable;
          case "setTimeout": {
            const { session } = stream2;
            if (session !== void 0) {
              return session.setTimeout.bind(session);
            }
            return stream2.setTimeout.bind(stream2);
          }
          case "write":
          case "read":
          case "pause":
          case "resume":
            throw new ERR_HTTP2_NO_SOCKET_MANIPULATION();
          default: {
            const reference = stream2.session === void 0 ? stream2 : stream2.session.socket;
            const value = reference[property];
            return typeof value === "function" ? value.bind(reference) : value;
          }
        }
      },
      getPrototypeOf(stream2) {
        if (stream2.session !== void 0) {
          return Reflect.getPrototypeOf(stream2.session.socket);
        }
        return Reflect.getPrototypeOf(stream2);
      },
      set(stream2, property, value) {
        switch (property) {
          case "writable":
          case "readable":
          case "destroyed":
          case "on":
          case "once":
          case "end":
          case "emit":
          case "destroy":
            stream2[property] = value;
            return true;
          case "setTimeout": {
            const { session } = stream2;
            if (session === void 0) {
              stream2.setTimeout = value;
            } else {
              session.setTimeout = value;
            }
            return true;
          }
          case "write":
          case "read":
          case "pause":
          case "resume":
            throw new ERR_HTTP2_NO_SOCKET_MANIPULATION();
          default: {
            const reference = stream2.session === void 0 ? stream2 : stream2.session.socket;
            reference[property] = value;
            return true;
          }
        }
      }
    };
    module2.exports = proxySocketHandler;
  }
});

// node_modules/http2-wrapper/source/client-request.js
var require_client_request = __commonJS({
  "node_modules/http2-wrapper/source/client-request.js"(exports2, module2) {
    "use strict";
    var { URL: URL8, urlToHttpOptions } = require("url");
    var http24 = require("http2");
    var { Writable } = require("stream");
    var { Agent: Agent2, globalAgent } = require_agent();
    var IncomingMessage = require_incoming_message();
    var proxyEvents2 = require_proxy_events();
    var {
      ERR_INVALID_ARG_TYPE,
      ERR_INVALID_PROTOCOL,
      ERR_HTTP_HEADERS_SENT
    } = require_errors();
    var validateHeaderName = require_validate_header_name();
    var validateHeaderValue = require_validate_header_value();
    var proxySocketHandler = require_proxy_socket_handler();
    var {
      HTTP2_HEADER_STATUS,
      HTTP2_HEADER_METHOD,
      HTTP2_HEADER_PATH,
      HTTP2_HEADER_AUTHORITY,
      HTTP2_METHOD_CONNECT
    } = http24.constants;
    var kHeaders = /* @__PURE__ */ Symbol("headers");
    var kOrigin = /* @__PURE__ */ Symbol("origin");
    var kSession = /* @__PURE__ */ Symbol("session");
    var kOptions = /* @__PURE__ */ Symbol("options");
    var kFlushedHeaders = /* @__PURE__ */ Symbol("flushedHeaders");
    var kJobs = /* @__PURE__ */ Symbol("jobs");
    var kPendingAgentPromise = /* @__PURE__ */ Symbol("pendingAgentPromise");
    var ClientRequest3 = class extends Writable {
      static {
        __name(this, "ClientRequest");
      }
      constructor(input, options, callback) {
        super({
          autoDestroy: false,
          emitClose: false
        });
        if (typeof input === "string") {
          input = urlToHttpOptions(new URL8(input));
        } else if (input instanceof URL8) {
          input = urlToHttpOptions(input);
        } else {
          input = { ...input };
        }
        if (typeof options === "function" || options === void 0) {
          callback = options;
          options = input;
        } else {
          options = Object.assign(input, options);
        }
        if (options.h2session) {
          this[kSession] = options.h2session;
          if (this[kSession].destroyed) {
            throw new Error("The session has been closed already");
          }
          this.protocol = this[kSession].socket.encrypted ? "https:" : "http:";
        } else if (options.agent === false) {
          this.agent = new Agent2({ maxEmptySessions: 0 });
        } else if (typeof options.agent === "undefined" || options.agent === null) {
          this.agent = globalAgent;
        } else if (typeof options.agent.request === "function") {
          this.agent = options.agent;
        } else {
          throw new ERR_INVALID_ARG_TYPE("options.agent", ["http2wrapper.Agent-like Object", "undefined", "false"], options.agent);
        }
        if (this.agent) {
          this.protocol = this.agent.protocol;
        }
        if (options.protocol && options.protocol !== this.protocol) {
          throw new ERR_INVALID_PROTOCOL(options.protocol, this.protocol);
        }
        if (!options.port) {
          options.port = options.defaultPort || this.agent && this.agent.defaultPort || 443;
        }
        options.host = options.hostname || options.host || "localhost";
        delete options.hostname;
        const { timeout } = options;
        options.timeout = void 0;
        this[kHeaders] = /* @__PURE__ */ Object.create(null);
        this[kJobs] = [];
        this[kPendingAgentPromise] = void 0;
        this.socket = null;
        this.connection = null;
        this.method = options.method || "GET";
        if (!(this.method === "CONNECT" && (options.path === "/" || options.path === void 0))) {
          this.path = options.path;
        }
        this.res = null;
        this.aborted = false;
        this.reusedSocket = false;
        const { headers } = options;
        if (headers) {
          for (const header in headers) {
            this.setHeader(header, headers[header]);
          }
        }
        if (options.auth && !("authorization" in this[kHeaders])) {
          this[kHeaders].authorization = "Basic " + Buffer.from(options.auth).toString("base64");
        }
        options.session = options.tlsSession;
        options.path = options.socketPath;
        this[kOptions] = options;
        this[kOrigin] = new URL8(`${this.protocol}//${options.servername || options.host}:${options.port}`);
        const reuseSocket = options._reuseSocket;
        if (reuseSocket) {
          options.createConnection = (...args) => {
            if (reuseSocket.destroyed) {
              return this.agent.createConnection(...args);
            }
            return reuseSocket;
          };
          this.agent.getSession(this[kOrigin], this[kOptions]).catch(() => {
          });
        }
        if (timeout) {
          this.setTimeout(timeout);
        }
        if (callback) {
          this.once("response", callback);
        }
        this[kFlushedHeaders] = false;
      }
      get method() {
        return this[kHeaders][HTTP2_HEADER_METHOD];
      }
      set method(value) {
        if (value) {
          this[kHeaders][HTTP2_HEADER_METHOD] = value.toUpperCase();
        }
      }
      get path() {
        const header = this.method === "CONNECT" ? HTTP2_HEADER_AUTHORITY : HTTP2_HEADER_PATH;
        return this[kHeaders][header];
      }
      set path(value) {
        if (value) {
          const header = this.method === "CONNECT" ? HTTP2_HEADER_AUTHORITY : HTTP2_HEADER_PATH;
          this[kHeaders][header] = value;
        }
      }
      get host() {
        return this[kOrigin].hostname;
      }
      set host(_value) {
      }
      get _mustNotHaveABody() {
        return this.method === "GET" || this.method === "HEAD" || this.method === "DELETE";
      }
      _write(chunk2, encoding, callback) {
        if (this._mustNotHaveABody) {
          callback(new Error("The GET, HEAD and DELETE methods must NOT have a body"));
          return;
        }
        this.flushHeaders();
        const callWrite = /* @__PURE__ */ __name(() => this._request.write(chunk2, encoding, callback), "callWrite");
        if (this._request) {
          callWrite();
        } else {
          this[kJobs].push(callWrite);
        }
      }
      _final(callback) {
        this.flushHeaders();
        const callEnd = /* @__PURE__ */ __name(() => {
          if (this._mustNotHaveABody || this.method === "CONNECT") {
            callback();
            return;
          }
          this._request.end(callback);
        }, "callEnd");
        if (this._request) {
          callEnd();
        } else {
          this[kJobs].push(callEnd);
        }
      }
      abort() {
        if (this.res && this.res.complete) {
          return;
        }
        if (!this.aborted) {
          process.nextTick(() => this.emit("abort"));
        }
        this.aborted = true;
        this.destroy();
      }
      async _destroy(error, callback) {
        if (this.res) {
          this.res._dump();
        }
        if (this._request) {
          this._request.destroy();
        } else {
          process.nextTick(() => {
            this.emit("close");
          });
        }
        try {
          await this[kPendingAgentPromise];
        } catch (internalError) {
          if (this.aborted) {
            error = internalError;
          }
        }
        callback(error);
      }
      async flushHeaders() {
        if (this[kFlushedHeaders] || this.destroyed) {
          return;
        }
        this[kFlushedHeaders] = true;
        const isConnectMethod = this.method === HTTP2_METHOD_CONNECT;
        const onStream = /* @__PURE__ */ __name((stream2) => {
          this._request = stream2;
          if (this.destroyed) {
            stream2.destroy();
            return;
          }
          if (!isConnectMethod) {
            proxyEvents2(stream2, this, ["timeout", "continue"]);
          }
          stream2.once("error", (error) => {
            this.destroy(error);
          });
          stream2.once("aborted", () => {
            const { res } = this;
            if (res) {
              res.aborted = true;
              res.emit("aborted");
              res.destroy();
            } else {
              this.destroy(new Error("The server aborted the HTTP/2 stream"));
            }
          });
          const onResponse2 = /* @__PURE__ */ __name((headers, flags, rawHeaders) => {
            const response = new IncomingMessage(this.socket, stream2.readableHighWaterMark);
            this.res = response;
            response.url = `${this[kOrigin].origin}${this.path}`;
            response.req = this;
            response.statusCode = headers[HTTP2_HEADER_STATUS];
            response.headers = headers;
            response.rawHeaders = rawHeaders;
            response.once("end", () => {
              response.complete = true;
              response.socket = null;
              response.connection = null;
            });
            if (isConnectMethod) {
              response.upgrade = true;
              if (this.emit("connect", response, stream2, Buffer.alloc(0))) {
                this.emit("close");
              } else {
                stream2.destroy();
              }
            } else {
              stream2.on("data", (chunk2) => {
                if (!response._dumped && !response.push(chunk2)) {
                  stream2.pause();
                }
              });
              stream2.once("end", () => {
                if (!this.aborted) {
                  response.push(null);
                }
              });
              if (!this.emit("response", response)) {
                response._dump();
              }
            }
          }, "onResponse");
          stream2.once("response", onResponse2);
          stream2.once("headers", (headers) => this.emit("information", { statusCode: headers[HTTP2_HEADER_STATUS] }));
          stream2.once("trailers", (trailers, flags, rawTrailers) => {
            const { res } = this;
            if (res === null) {
              onResponse2(trailers, flags, rawTrailers);
              return;
            }
            res.trailers = trailers;
            res.rawTrailers = rawTrailers;
          });
          stream2.once("close", () => {
            const { aborted, res } = this;
            if (res) {
              if (aborted) {
                res.aborted = true;
                res.emit("aborted");
                res.destroy();
              }
              const finish = /* @__PURE__ */ __name(() => {
                res.emit("close");
                this.destroy();
                this.emit("close");
              }, "finish");
              if (res.readable) {
                res.once("end", finish);
              } else {
                finish();
              }
              return;
            }
            if (!this.destroyed) {
              this.destroy(new Error("The HTTP/2 stream has been early terminated"));
              this.emit("close");
              return;
            }
            this.destroy();
            this.emit("close");
          });
          this.socket = new Proxy(stream2, proxySocketHandler);
          for (const job of this[kJobs]) {
            job();
          }
          this[kJobs].length = 0;
          this.emit("socket", this.socket);
        }, "onStream");
        if (!(HTTP2_HEADER_AUTHORITY in this[kHeaders]) && !isConnectMethod) {
          this[kHeaders][HTTP2_HEADER_AUTHORITY] = this[kOrigin].host;
        }
        if (this[kSession]) {
          try {
            onStream(this[kSession].request(this[kHeaders]));
          } catch (error) {
            this.destroy(error);
          }
        } else {
          this.reusedSocket = true;
          try {
            const promise = this.agent.request(this[kOrigin], this[kOptions], this[kHeaders]);
            this[kPendingAgentPromise] = promise;
            onStream(await promise);
            this[kPendingAgentPromise] = false;
          } catch (error) {
            this[kPendingAgentPromise] = false;
            this.destroy(error);
          }
        }
      }
      get connection() {
        return this.socket;
      }
      set connection(value) {
        this.socket = value;
      }
      getHeaderNames() {
        return Object.keys(this[kHeaders]);
      }
      hasHeader(name) {
        if (typeof name !== "string") {
          throw new ERR_INVALID_ARG_TYPE("name", "string", name);
        }
        return Boolean(this[kHeaders][name.toLowerCase()]);
      }
      getHeader(name) {
        if (typeof name !== "string") {
          throw new ERR_INVALID_ARG_TYPE("name", "string", name);
        }
        return this[kHeaders][name.toLowerCase()];
      }
      get headersSent() {
        return this[kFlushedHeaders];
      }
      removeHeader(name) {
        if (typeof name !== "string") {
          throw new ERR_INVALID_ARG_TYPE("name", "string", name);
        }
        if (this.headersSent) {
          throw new ERR_HTTP_HEADERS_SENT("remove");
        }
        delete this[kHeaders][name.toLowerCase()];
      }
      setHeader(name, value) {
        if (this.headersSent) {
          throw new ERR_HTTP_HEADERS_SENT("set");
        }
        validateHeaderName(name);
        validateHeaderValue(name, value);
        const lowercased = name.toLowerCase();
        if (lowercased === "connection") {
          if (value.toLowerCase() === "keep-alive") {
            return;
          }
          throw new Error(`Invalid 'connection' header: ${value}`);
        }
        if (lowercased === "host" && this.method === "CONNECT") {
          this[kHeaders][HTTP2_HEADER_AUTHORITY] = value;
        } else {
          this[kHeaders][lowercased] = value;
        }
      }
      setNoDelay() {
      }
      setSocketKeepAlive() {
      }
      setTimeout(ms, callback) {
        const applyTimeout = /* @__PURE__ */ __name(() => this._request.setTimeout(ms, callback), "applyTimeout");
        if (this._request) {
          applyTimeout();
        } else {
          this[kJobs].push(applyTimeout);
        }
        return this;
      }
      get maxHeadersCount() {
        if (!this.destroyed && this._request) {
          return this._request.session.localSettings.maxHeaderListSize;
        }
        return void 0;
      }
      set maxHeadersCount(_value) {
      }
    };
    module2.exports = ClientRequest3;
  }
});

// node_modules/resolve-alpn/index.js
var require_resolve_alpn = __commonJS({
  "node_modules/resolve-alpn/index.js"(exports2, module2) {
    "use strict";
    var tls3 = require("tls");
    module2.exports = (options = {}, connect2 = tls3.connect) => new Promise((resolve, reject) => {
      let timeout = false;
      let socket;
      const callback = /* @__PURE__ */ __name(async () => {
        await socketPromise;
        socket.off("timeout", onTimeout);
        socket.off("error", reject);
        if (options.resolveSocket) {
          resolve({ alpnProtocol: socket.alpnProtocol, socket, timeout });
          if (timeout) {
            await Promise.resolve();
            socket.emit("timeout");
          }
        } else {
          socket.destroy();
          resolve({ alpnProtocol: socket.alpnProtocol, timeout });
        }
      }, "callback");
      const onTimeout = /* @__PURE__ */ __name(async () => {
        timeout = true;
        callback();
      }, "onTimeout");
      const socketPromise = (async () => {
        try {
          socket = await connect2(options, callback);
          socket.on("error", reject);
          socket.once("timeout", onTimeout);
        } catch (error) {
          reject(error);
        }
      })();
    });
  }
});

// node_modules/http2-wrapper/source/utils/calculate-server-name.js
var require_calculate_server_name = __commonJS({
  "node_modules/http2-wrapper/source/utils/calculate-server-name.js"(exports2, module2) {
    "use strict";
    var { isIP } = require("net");
    var assert2 = require("assert");
    var getHost = /* @__PURE__ */ __name((host) => {
      if (host[0] === "[") {
        const idx2 = host.indexOf("]");
        assert2(idx2 !== -1);
        return host.slice(1, idx2);
      }
      const idx = host.indexOf(":");
      if (idx === -1) {
        return host;
      }
      return host.slice(0, idx);
    }, "getHost");
    module2.exports = (host) => {
      const servername = getHost(host);
      if (isIP(servername)) {
        return "";
      }
      return servername;
    };
  }
});

// node_modules/http2-wrapper/source/auto.js
var require_auto = __commonJS({
  "node_modules/http2-wrapper/source/auto.js"(exports2, module2) {
    "use strict";
    var { URL: URL8, urlToHttpOptions } = require("url");
    var http5 = require("http");
    var https4 = require("https");
    var resolveALPN = require_resolve_alpn();
    var QuickLRU2 = require_quick_lru();
    var { Agent: Agent2, globalAgent } = require_agent();
    var Http2ClientRequest = require_client_request();
    var calculateServerName = require_calculate_server_name();
    var delayAsyncDestroy = require_delay_async_destroy();
    var cache = new QuickLRU2({ maxSize: 100 });
    var queue = /* @__PURE__ */ new Map();
    var installSocket = /* @__PURE__ */ __name((agent, socket, options) => {
      socket._httpMessage = { shouldKeepAlive: true };
      const onFree = /* @__PURE__ */ __name(() => {
        agent.emit("free", socket, options);
      }, "onFree");
      socket.on("free", onFree);
      const onClose = /* @__PURE__ */ __name(() => {
        agent.removeSocket(socket, options);
      }, "onClose");
      socket.on("close", onClose);
      const onTimeout = /* @__PURE__ */ __name(() => {
        const { freeSockets } = agent;
        for (const sockets of Object.values(freeSockets)) {
          if (sockets.includes(socket)) {
            socket.destroy();
            return;
          }
        }
      }, "onTimeout");
      socket.on("timeout", onTimeout);
      const onRemove = /* @__PURE__ */ __name(() => {
        agent.removeSocket(socket, options);
        socket.off("close", onClose);
        socket.off("free", onFree);
        socket.off("timeout", onTimeout);
        socket.off("agentRemove", onRemove);
      }, "onRemove");
      socket.on("agentRemove", onRemove);
      agent.emit("free", socket, options);
    }, "installSocket");
    var createResolveProtocol2 = /* @__PURE__ */ __name((cache2, queue2 = /* @__PURE__ */ new Map(), connect2 = void 0) => {
      return async (options) => {
        const name = `${options.host}:${options.port}:${options.ALPNProtocols.sort()}`;
        if (!cache2.has(name)) {
          if (queue2.has(name)) {
            const result = await queue2.get(name);
            return { alpnProtocol: result.alpnProtocol };
          }
          const { path: path2 } = options;
          options.path = options.socketPath;
          const resultPromise = resolveALPN(options, connect2);
          queue2.set(name, resultPromise);
          try {
            const result = await resultPromise;
            cache2.set(name, result.alpnProtocol);
            queue2.delete(name);
            options.path = path2;
            return result;
          } catch (error) {
            queue2.delete(name);
            options.path = path2;
            throw error;
          }
        }
        return { alpnProtocol: cache2.get(name) };
      };
    }, "createResolveProtocol");
    var defaultResolveProtocol = createResolveProtocol2(cache, queue);
    module2.exports = async (input, options, callback) => {
      if (typeof input === "string") {
        input = urlToHttpOptions(new URL8(input));
      } else if (input instanceof URL8) {
        input = urlToHttpOptions(input);
      } else {
        input = { ...input };
      }
      if (typeof options === "function" || options === void 0) {
        callback = options;
        options = input;
      } else {
        options = Object.assign(input, options);
      }
      options.ALPNProtocols = options.ALPNProtocols || ["h2", "http/1.1"];
      if (!Array.isArray(options.ALPNProtocols) || options.ALPNProtocols.length === 0) {
        throw new Error("The `ALPNProtocols` option must be an Array with at least one entry");
      }
      options.protocol = options.protocol || "https:";
      const isHttps = options.protocol === "https:";
      options.host = options.hostname || options.host || "localhost";
      options.session = options.tlsSession;
      options.servername = options.servername || calculateServerName(options.headers && options.headers.host || options.host);
      options.port = options.port || (isHttps ? 443 : 80);
      options._defaultAgent = isHttps ? https4.globalAgent : http5.globalAgent;
      const resolveProtocol = options.resolveProtocol || defaultResolveProtocol;
      let { agent } = options;
      if (agent !== void 0 && agent !== false && agent.constructor.name !== "Object") {
        throw new Error("The `options.agent` can be only an object `http`, `https` or `http2` properties");
      }
      if (isHttps) {
        options.resolveSocket = true;
        let { socket, alpnProtocol, timeout } = await resolveProtocol(options);
        if (timeout) {
          if (socket) {
            socket.destroy();
          }
          const error = new Error(`Timed out resolving ALPN: ${options.timeout} ms`);
          error.code = "ETIMEDOUT";
          error.ms = options.timeout;
          throw error;
        }
        if (socket && options.createConnection) {
          socket.destroy();
          socket = void 0;
        }
        delete options.resolveSocket;
        const isHttp2 = alpnProtocol === "h2";
        if (agent) {
          agent = isHttp2 ? agent.http2 : agent.https;
          options.agent = agent;
        }
        if (agent === void 0) {
          agent = isHttp2 ? globalAgent : https4.globalAgent;
        }
        if (socket) {
          if (agent === false) {
            socket.destroy();
          } else {
            const defaultCreateConnection = (isHttp2 ? Agent2 : https4.Agent).prototype.createConnection;
            if (agent.createConnection === defaultCreateConnection) {
              if (isHttp2) {
                options._reuseSocket = socket;
              } else {
                installSocket(agent, socket, options);
              }
            } else {
              socket.destroy();
            }
          }
        }
        if (isHttp2) {
          return delayAsyncDestroy(new Http2ClientRequest(options, callback));
        }
      } else if (agent) {
        options.agent = agent.http;
      }
      if (options.headers) {
        options.headers = { ...options.headers };
        if (options.headers[":authority"]) {
          if (!options.headers.host) {
            options.headers.host = options.headers[":authority"];
          }
          delete options.headers[":authority"];
        }
        delete options.headers[":method"];
        delete options.headers[":scheme"];
        delete options.headers[":path"];
      }
      return delayAsyncDestroy(http5.request(options, callback));
    };
    module2.exports.protocolCache = cache;
    module2.exports.resolveProtocol = defaultResolveProtocol;
    module2.exports.createResolveProtocol = createResolveProtocol2;
  }
});

// node_modules/http2-wrapper/source/utils/js-stream-socket.js
var require_js_stream_socket = __commonJS({
  "node_modules/http2-wrapper/source/utils/js-stream-socket.js"(exports2, module2) {
    "use strict";
    var stream2 = require("stream");
    var tls3 = require("tls");
    var JSStreamSocket = new tls3.TLSSocket(new stream2.PassThrough())._handle._parentWrap.constructor;
    module2.exports = JSStreamSocket;
  }
});

// node_modules/http2-wrapper/source/proxies/unexpected-status-code-error.js
var require_unexpected_status_code_error = __commonJS({
  "node_modules/http2-wrapper/source/proxies/unexpected-status-code-error.js"(exports2, module2) {
    "use strict";
    var UnexpectedStatusCodeError = class extends Error {
      static {
        __name(this, "UnexpectedStatusCodeError");
      }
      constructor(statusCode, statusMessage = "") {
        super(`The proxy server rejected the request with status code ${statusCode} (${statusMessage || "empty status message"})`);
        this.statusCode = statusCode;
        this.statusMessage = statusMessage;
      }
    };
    module2.exports = UnexpectedStatusCodeError;
  }
});

// node_modules/http2-wrapper/source/utils/check-type.js
var require_check_type = __commonJS({
  "node_modules/http2-wrapper/source/utils/check-type.js"(exports2, module2) {
    "use strict";
    var checkType = /* @__PURE__ */ __name((name, value, types2) => {
      const valid = types2.some((type) => {
        const typeofType = typeof type;
        if (typeofType === "string") {
          return typeof value === type;
        }
        return value instanceof type;
      });
      if (!valid) {
        const names = types2.map((type) => typeof type === "string" ? type : type.name);
        throw new TypeError(`Expected '${name}' to be a type of ${names.join(" or ")}, got ${typeof value}`);
      }
    }, "checkType");
    module2.exports = checkType;
  }
});

// node_modules/http2-wrapper/source/proxies/initialize.js
var require_initialize = __commonJS({
  "node_modules/http2-wrapper/source/proxies/initialize.js"(exports2, module2) {
    "use strict";
    var { URL: URL8 } = require("url");
    var checkType = require_check_type();
    module2.exports = (self2, proxyOptions) => {
      checkType("proxyOptions", proxyOptions, ["object"]);
      checkType("proxyOptions.headers", proxyOptions.headers, ["object", "undefined"]);
      checkType("proxyOptions.raw", proxyOptions.raw, ["boolean", "undefined"]);
      checkType("proxyOptions.url", proxyOptions.url, [URL8, "string"]);
      const url = new URL8(proxyOptions.url);
      self2.proxyOptions = {
        raw: true,
        ...proxyOptions,
        headers: { ...proxyOptions.headers },
        url
      };
    };
  }
});

// node_modules/http2-wrapper/source/proxies/get-auth-headers.js
var require_get_auth_headers = __commonJS({
  "node_modules/http2-wrapper/source/proxies/get-auth-headers.js"(exports2, module2) {
    "use strict";
    module2.exports = (self2) => {
      const { username, password } = self2.proxyOptions.url;
      if (username || password) {
        const data = `${username}:${password}`;
        const authorization = `Basic ${Buffer.from(data).toString("base64")}`;
        return {
          "proxy-authorization": authorization,
          authorization
        };
      }
      return {};
    };
  }
});

// node_modules/http2-wrapper/source/proxies/h1-over-h2.js
var require_h1_over_h2 = __commonJS({
  "node_modules/http2-wrapper/source/proxies/h1-over-h2.js"(exports2, module2) {
    "use strict";
    var tls3 = require("tls");
    var http5 = require("http");
    var https4 = require("https");
    var JSStreamSocket = require_js_stream_socket();
    var { globalAgent } = require_agent();
    var UnexpectedStatusCodeError = require_unexpected_status_code_error();
    var initialize2 = require_initialize();
    var getAuthorizationHeaders = require_get_auth_headers();
    var createConnection = /* @__PURE__ */ __name((self2, options, callback) => {
      (async () => {
        try {
          const { proxyOptions } = self2;
          const { url, headers, raw } = proxyOptions;
          const stream2 = await globalAgent.request(url, proxyOptions, {
            ...getAuthorizationHeaders(self2),
            ...headers,
            ":method": "CONNECT",
            ":authority": `${options.host}:${options.port}`
          });
          stream2.once("error", callback);
          stream2.once("response", (headers2) => {
            const statusCode = headers2[":status"];
            if (statusCode !== 200) {
              callback(new UnexpectedStatusCodeError(statusCode, ""));
              return;
            }
            const encrypted = self2 instanceof https4.Agent;
            if (raw && encrypted) {
              options.socket = stream2;
              const secureStream = tls3.connect(options);
              secureStream.once("close", () => {
                stream2.destroy();
              });
              callback(null, secureStream);
              return;
            }
            const socket = new JSStreamSocket(stream2);
            socket.encrypted = false;
            socket._handle.getpeername = (out) => {
              out.family = void 0;
              out.address = void 0;
              out.port = void 0;
            };
            callback(null, socket);
          });
        } catch (error) {
          callback(error);
        }
      })();
    }, "createConnection");
    var HttpOverHttp22 = class extends http5.Agent {
      static {
        __name(this, "HttpOverHttp2");
      }
      constructor(options) {
        super(options);
        initialize2(this, options.proxyOptions);
      }
      createConnection(options, callback) {
        createConnection(this, options, callback);
      }
    };
    var HttpsOverHttp22 = class extends https4.Agent {
      static {
        __name(this, "HttpsOverHttp2");
      }
      constructor(options) {
        super(options);
        initialize2(this, options.proxyOptions);
      }
      createConnection(options, callback) {
        createConnection(this, options, callback);
      }
    };
    module2.exports = {
      HttpOverHttp2: HttpOverHttp22,
      HttpsOverHttp2: HttpsOverHttp22
    };
  }
});

// node_modules/http2-wrapper/source/proxies/h2-over-hx.js
var require_h2_over_hx = __commonJS({
  "node_modules/http2-wrapper/source/proxies/h2-over-hx.js"(exports2, module2) {
    "use strict";
    var { Agent: Agent2 } = require_agent();
    var JSStreamSocket = require_js_stream_socket();
    var UnexpectedStatusCodeError = require_unexpected_status_code_error();
    var initialize2 = require_initialize();
    var Http2OverHttpX = class extends Agent2 {
      static {
        __name(this, "Http2OverHttpX");
      }
      constructor(options) {
        super(options);
        initialize2(this, options.proxyOptions);
      }
      async createConnection(origin, options) {
        const authority = `${origin.hostname}:${origin.port || 443}`;
        const [stream2, statusCode, statusMessage] = await this._getProxyStream(authority);
        if (statusCode !== 200) {
          throw new UnexpectedStatusCodeError(statusCode, statusMessage);
        }
        if (this.proxyOptions.raw) {
          options.socket = stream2;
        } else {
          const socket = new JSStreamSocket(stream2);
          socket.encrypted = false;
          socket._handle.getpeername = (out) => {
            out.family = void 0;
            out.address = void 0;
            out.port = void 0;
          };
          return socket;
        }
        return super.createConnection(origin, options);
      }
    };
    module2.exports = Http2OverHttpX;
  }
});

// node_modules/http2-wrapper/source/proxies/h2-over-h2.js
var require_h2_over_h2 = __commonJS({
  "node_modules/http2-wrapper/source/proxies/h2-over-h2.js"(exports2, module2) {
    "use strict";
    var { globalAgent } = require_agent();
    var Http2OverHttpX = require_h2_over_hx();
    var getAuthorizationHeaders = require_get_auth_headers();
    var getStatusCode = /* @__PURE__ */ __name((stream2) => new Promise((resolve, reject) => {
      stream2.once("error", reject);
      stream2.once("response", (headers) => {
        stream2.off("error", reject);
        resolve(headers[":status"]);
      });
    }), "getStatusCode");
    var Http2OverHttp22 = class extends Http2OverHttpX {
      static {
        __name(this, "Http2OverHttp2");
      }
      async _getProxyStream(authority) {
        const { proxyOptions } = this;
        const headers = {
          ...getAuthorizationHeaders(this),
          ...proxyOptions.headers,
          ":method": "CONNECT",
          ":authority": authority
        };
        const stream2 = await globalAgent.request(proxyOptions.url, proxyOptions, headers);
        const statusCode = await getStatusCode(stream2);
        return [stream2, statusCode, ""];
      }
    };
    module2.exports = Http2OverHttp22;
  }
});

// node_modules/http2-wrapper/source/proxies/h2-over-h1.js
var require_h2_over_h1 = __commonJS({
  "node_modules/http2-wrapper/source/proxies/h2-over-h1.js"(exports2, module2) {
    "use strict";
    var http5 = require("http");
    var https4 = require("https");
    var Http2OverHttpX = require_h2_over_hx();
    var getAuthorizationHeaders = require_get_auth_headers();
    var getStream = /* @__PURE__ */ __name((request) => new Promise((resolve, reject) => {
      const onConnect = /* @__PURE__ */ __name((response, socket, head) => {
        socket.unshift(head);
        request.off("error", reject);
        resolve([socket, response.statusCode, response.statusMessage]);
      }, "onConnect");
      request.once("error", reject);
      request.once("connect", onConnect);
    }), "getStream");
    var Http2OverHttp3 = class extends Http2OverHttpX {
      static {
        __name(this, "Http2OverHttp");
      }
      async _getProxyStream(authority) {
        const { proxyOptions } = this;
        const { url, headers } = this.proxyOptions;
        const network = url.protocol === "https:" ? https4 : http5;
        const request = network.request({
          ...proxyOptions,
          hostname: url.hostname,
          port: url.port,
          path: authority,
          headers: {
            ...getAuthorizationHeaders(this),
            ...headers,
            host: authority
          },
          method: "CONNECT"
        }).end();
        return getStream(request);
      }
    };
    module2.exports = {
      Http2OverHttp: Http2OverHttp3,
      Http2OverHttps: Http2OverHttp3
    };
  }
});

// node_modules/http2-wrapper/source/index.js
var require_source = __commonJS({
  "node_modules/http2-wrapper/source/index.js"(exports2, module2) {
    "use strict";
    var http24 = require("http2");
    var {
      Agent: Agent2,
      globalAgent
    } = require_agent();
    var ClientRequest3 = require_client_request();
    var IncomingMessage = require_incoming_message();
    var auto4 = require_auto();
    var {
      HttpOverHttp2: HttpOverHttp22,
      HttpsOverHttp2: HttpsOverHttp22
    } = require_h1_over_h2();
    var Http2OverHttp22 = require_h2_over_h2();
    var {
      Http2OverHttp: Http2OverHttp3,
      Http2OverHttps: Http2OverHttps2
    } = require_h2_over_h1();
    var validateHeaderName = require_validate_header_name();
    var validateHeaderValue = require_validate_header_value();
    var request = /* @__PURE__ */ __name((url, options, callback) => new ClientRequest3(url, options, callback), "request");
    var get = /* @__PURE__ */ __name((url, options, callback) => {
      const req = new ClientRequest3(url, options, callback);
      req.end();
      return req;
    }, "get");
    module2.exports = {
      ...http24,
      ClientRequest: ClientRequest3,
      IncomingMessage,
      Agent: Agent2,
      globalAgent,
      request,
      get,
      auto: auto4,
      proxies: {
        HttpOverHttp2: HttpOverHttp22,
        HttpsOverHttp2: HttpsOverHttp22,
        Http2OverHttp2: Http2OverHttp22,
        Http2OverHttp: Http2OverHttp3,
        Http2OverHttps: Http2OverHttps2
      },
      validateHeaderName,
      validateHeaderValue
    };
  }
});

// node_modules/tslib/tslib.es6.mjs
var tslib_es6_exports = {};
__export(tslib_es6_exports, {
  __addDisposableResource: () => __addDisposableResource,
  __assign: () => __assign,
  __asyncDelegator: () => __asyncDelegator,
  __asyncGenerator: () => __asyncGenerator,
  __asyncValues: () => __asyncValues,
  __await: () => __await,
  __awaiter: () => __awaiter,
  __classPrivateFieldGet: () => __classPrivateFieldGet,
  __classPrivateFieldIn: () => __classPrivateFieldIn,
  __classPrivateFieldSet: () => __classPrivateFieldSet,
  __createBinding: () => __createBinding,
  __decorate: () => __decorate,
  __disposeResources: () => __disposeResources,
  __esDecorate: () => __esDecorate,
  __exportStar: () => __exportStar,
  __extends: () => __extends,
  __generator: () => __generator,
  __importDefault: () => __importDefault,
  __importStar: () => __importStar,
  __makeTemplateObject: () => __makeTemplateObject,
  __metadata: () => __metadata,
  __param: () => __param,
  __propKey: () => __propKey,
  __read: () => __read,
  __rest: () => __rest,
  __rewriteRelativeImportExtension: () => __rewriteRelativeImportExtension,
  __runInitializers: () => __runInitializers,
  __setFunctionName: () => __setFunctionName,
  __spread: () => __spread,
  __spreadArray: () => __spreadArray,
  __spreadArrays: () => __spreadArrays,
  __values: () => __values,
  default: () => tslib_es6_default
});
function __extends(d, b) {
  if (typeof b !== "function" && b !== null)
    throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
  extendStatics(d, b);
  function __() {
    this.constructor = d;
  }
  __name(__, "__");
  d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
}
function __rest(s, e) {
  var t = {};
  for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
    t[p] = s[p];
  if (s != null && typeof Object.getOwnPropertySymbols === "function")
    for (var i2 = 0, p = Object.getOwnPropertySymbols(s); i2 < p.length; i2++) {
      if (e.indexOf(p[i2]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i2]))
        t[p[i2]] = s[p[i2]];
    }
  return t;
}
function __decorate(decorators, target, key, desc) {
  var c3 = arguments.length, r = c3 < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
  if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
  else for (var i2 = decorators.length - 1; i2 >= 0; i2--) if (d = decorators[i2]) r = (c3 < 3 ? d(r) : c3 > 3 ? d(target, key, r) : d(target, key)) || r;
  return c3 > 3 && r && Object.defineProperty(target, key, r), r;
}
function __param(paramIndex, decorator) {
  return function(target, key) {
    decorator(target, key, paramIndex);
  };
}
function __esDecorate(ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
  function accept(f) {
    if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected");
    return f;
  }
  __name(accept, "accept");
  var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
  var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
  var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
  var _, done = false;
  for (var i2 = decorators.length - 1; i2 >= 0; i2--) {
    var context2 = {};
    for (var p in contextIn) context2[p] = p === "access" ? {} : contextIn[p];
    for (var p in contextIn.access) context2.access[p] = contextIn.access[p];
    context2.addInitializer = function(f) {
      if (done) throw new TypeError("Cannot add initializers after decoration has completed");
      extraInitializers.push(accept(f || null));
    };
    var result = (0, decorators[i2])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context2);
    if (kind === "accessor") {
      if (result === void 0) continue;
      if (result === null || typeof result !== "object") throw new TypeError("Object expected");
      if (_ = accept(result.get)) descriptor.get = _;
      if (_ = accept(result.set)) descriptor.set = _;
      if (_ = accept(result.init)) initializers.unshift(_);
    } else if (_ = accept(result)) {
      if (kind === "field") initializers.unshift(_);
      else descriptor[key] = _;
    }
  }
  if (target) Object.defineProperty(target, contextIn.name, descriptor);
  done = true;
}
function __runInitializers(thisArg, initializers, value) {
  var useValue = arguments.length > 2;
  for (var i2 = 0; i2 < initializers.length; i2++) {
    value = useValue ? initializers[i2].call(thisArg, value) : initializers[i2].call(thisArg);
  }
  return useValue ? value : void 0;
}
function __propKey(x) {
  return typeof x === "symbol" ? x : "".concat(x);
}
function __setFunctionName(f, name, prefix) {
  if (typeof name === "symbol") name = name.description ? "[".concat(name.description, "]") : "";
  return Object.defineProperty(f, "name", { configurable: true, value: prefix ? "".concat(prefix, " ", name) : name });
}
function __metadata(metadataKey, metadataValue) {
  if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(metadataKey, metadataValue);
}
function __awaiter(thisArg, _arguments, P, generator2) {
  function adopt(value) {
    return value instanceof P ? value : new P(function(resolve) {
      resolve(value);
    });
  }
  __name(adopt, "adopt");
  return new (P || (P = Promise))(function(resolve, reject) {
    function fulfilled(value) {
      try {
        step(generator2.next(value));
      } catch (e) {
        reject(e);
      }
    }
    __name(fulfilled, "fulfilled");
    function rejected(value) {
      try {
        step(generator2["throw"](value));
      } catch (e) {
        reject(e);
      }
    }
    __name(rejected, "rejected");
    function step(result) {
      result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
    }
    __name(step, "step");
    step((generator2 = generator2.apply(thisArg, _arguments || [])).next());
  });
}
function __generator(thisArg, body) {
  var _ = { label: 0, sent: /* @__PURE__ */ __name(function() {
    if (t[0] & 1) throw t[1];
    return t[1];
  }, "sent"), trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
  return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() {
    return this;
  }), g;
  function verb(n2) {
    return function(v) {
      return step([n2, v]);
    };
  }
  __name(verb, "verb");
  function step(op) {
    if (f) throw new TypeError("Generator is already executing.");
    while (g && (g = 0, op[0] && (_ = 0)), _) try {
      if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
      if (y = 0, t) op = [op[0] & 2, t.value];
      switch (op[0]) {
        case 0:
        case 1:
          t = op;
          break;
        case 4:
          _.label++;
          return { value: op[1], done: false };
        case 5:
          _.label++;
          y = op[1];
          op = [0];
          continue;
        case 7:
          op = _.ops.pop();
          _.trys.pop();
          continue;
        default:
          if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) {
            _ = 0;
            continue;
          }
          if (op[0] === 3 && (!t || op[1] > t[0] && op[1] < t[3])) {
            _.label = op[1];
            break;
          }
          if (op[0] === 6 && _.label < t[1]) {
            _.label = t[1];
            t = op;
            break;
          }
          if (t && _.label < t[2]) {
            _.label = t[2];
            _.ops.push(op);
            break;
          }
          if (t[2]) _.ops.pop();
          _.trys.pop();
          continue;
      }
      op = body.call(thisArg, _);
    } catch (e) {
      op = [6, e];
      y = 0;
    } finally {
      f = t = 0;
    }
    if (op[0] & 5) throw op[1];
    return { value: op[0] ? op[1] : void 0, done: true };
  }
  __name(step, "step");
}
function __exportStar(m, o2) {
  for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(o2, p)) __createBinding(o2, m, p);
}
function __values(o2) {
  var s = typeof Symbol === "function" && Symbol.iterator, m = s && o2[s], i2 = 0;
  if (m) return m.call(o2);
  if (o2 && typeof o2.length === "number") return {
    next: /* @__PURE__ */ __name(function() {
      if (o2 && i2 >= o2.length) o2 = void 0;
      return { value: o2 && o2[i2++], done: !o2 };
    }, "next")
  };
  throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
}
function __read(o2, n2) {
  var m = typeof Symbol === "function" && o2[Symbol.iterator];
  if (!m) return o2;
  var i2 = m.call(o2), r, ar = [], e;
  try {
    while ((n2 === void 0 || n2-- > 0) && !(r = i2.next()).done) ar.push(r.value);
  } catch (error) {
    e = { error };
  } finally {
    try {
      if (r && !r.done && (m = i2["return"])) m.call(i2);
    } finally {
      if (e) throw e.error;
    }
  }
  return ar;
}
function __spread() {
  for (var ar = [], i2 = 0; i2 < arguments.length; i2++)
    ar = ar.concat(__read(arguments[i2]));
  return ar;
}
function __spreadArrays() {
  for (var s = 0, i2 = 0, il = arguments.length; i2 < il; i2++) s += arguments[i2].length;
  for (var r = Array(s), k = 0, i2 = 0; i2 < il; i2++)
    for (var a2 = arguments[i2], j = 0, jl = a2.length; j < jl; j++, k++)
      r[k] = a2[j];
  return r;
}
function __spreadArray(to, from, pack) {
  if (pack || arguments.length === 2) for (var i2 = 0, l = from.length, ar; i2 < l; i2++) {
    if (ar || !(i2 in from)) {
      if (!ar) ar = Array.prototype.slice.call(from, 0, i2);
      ar[i2] = from[i2];
    }
  }
  return to.concat(ar || Array.prototype.slice.call(from));
}
function __await(v) {
  return this instanceof __await ? (this.v = v, this) : new __await(v);
}
function __asyncGenerator(thisArg, _arguments, generator2) {
  if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
  var g = generator2.apply(thisArg, _arguments || []), i2, q = [];
  return i2 = Object.create((typeof AsyncIterator === "function" ? AsyncIterator : Object).prototype), verb("next"), verb("throw"), verb("return", awaitReturn), i2[Symbol.asyncIterator] = function() {
    return this;
  }, i2;
  function awaitReturn(f) {
    return function(v) {
      return Promise.resolve(v).then(f, reject);
    };
  }
  __name(awaitReturn, "awaitReturn");
  function verb(n2, f) {
    if (g[n2]) {
      i2[n2] = function(v) {
        return new Promise(function(a2, b) {
          q.push([n2, v, a2, b]) > 1 || resume(n2, v);
        });
      };
      if (f) i2[n2] = f(i2[n2]);
    }
  }
  __name(verb, "verb");
  function resume(n2, v) {
    try {
      step(g[n2](v));
    } catch (e) {
      settle(q[0][3], e);
    }
  }
  __name(resume, "resume");
  function step(r) {
    r.value instanceof __await ? Promise.resolve(r.value.v).then(fulfill, reject) : settle(q[0][2], r);
  }
  __name(step, "step");
  function fulfill(value) {
    resume("next", value);
  }
  __name(fulfill, "fulfill");
  function reject(value) {
    resume("throw", value);
  }
  __name(reject, "reject");
  function settle(f, v) {
    if (f(v), q.shift(), q.length) resume(q[0][0], q[0][1]);
  }
  __name(settle, "settle");
}
function __asyncDelegator(o2) {
  var i2, p;
  return i2 = {}, verb("next"), verb("throw", function(e) {
    throw e;
  }), verb("return"), i2[Symbol.iterator] = function() {
    return this;
  }, i2;
  function verb(n2, f) {
    i2[n2] = o2[n2] ? function(v) {
      return (p = !p) ? { value: __await(o2[n2](v)), done: false } : f ? f(v) : v;
    } : f;
  }
  __name(verb, "verb");
}
function __asyncValues(o2) {
  if (!Symbol.asyncIterator) throw new TypeError("Symbol.asyncIterator is not defined.");
  var m = o2[Symbol.asyncIterator], i2;
  return m ? m.call(o2) : (o2 = typeof __values === "function" ? __values(o2) : o2[Symbol.iterator](), i2 = {}, verb("next"), verb("throw"), verb("return"), i2[Symbol.asyncIterator] = function() {
    return this;
  }, i2);
  function verb(n2) {
    i2[n2] = o2[n2] && function(v) {
      return new Promise(function(resolve, reject) {
        v = o2[n2](v), settle(resolve, reject, v.done, v.value);
      });
    };
  }
  __name(verb, "verb");
  function settle(resolve, reject, d, v) {
    Promise.resolve(v).then(function(v2) {
      resolve({ value: v2, done: d });
    }, reject);
  }
  __name(settle, "settle");
}
function __makeTemplateObject(cooked, raw) {
  if (Object.defineProperty) {
    Object.defineProperty(cooked, "raw", { value: raw });
  } else {
    cooked.raw = raw;
  }
  return cooked;
}
function __importStar(mod2) {
  if (mod2 && mod2.__esModule) return mod2;
  var result = {};
  if (mod2 != null) {
    for (var k = ownKeys(mod2), i2 = 0; i2 < k.length; i2++) if (k[i2] !== "default") __createBinding(result, mod2, k[i2]);
  }
  __setModuleDefault(result, mod2);
  return result;
}
function __importDefault(mod2) {
  return mod2 && mod2.__esModule ? mod2 : { default: mod2 };
}
function __classPrivateFieldGet(receiver, state, kind, f) {
  if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
  if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
  return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
}
function __classPrivateFieldSet(receiver, state, value, kind, f) {
  if (kind === "m") throw new TypeError("Private method is not writable");
  if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
  if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
  return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value), value;
}
function __classPrivateFieldIn(state, receiver) {
  if (receiver === null || typeof receiver !== "object" && typeof receiver !== "function") throw new TypeError("Cannot use 'in' operator on non-object");
  return typeof state === "function" ? receiver === state : state.has(receiver);
}
function __addDisposableResource(env, value, async) {
  if (value !== null && value !== void 0) {
    if (typeof value !== "object" && typeof value !== "function") throw new TypeError("Object expected.");
    var dispose, inner;
    if (async) {
      if (!Symbol.asyncDispose) throw new TypeError("Symbol.asyncDispose is not defined.");
      dispose = value[Symbol.asyncDispose];
    }
    if (dispose === void 0) {
      if (!Symbol.dispose) throw new TypeError("Symbol.dispose is not defined.");
      dispose = value[Symbol.dispose];
      if (async) inner = dispose;
    }
    if (typeof dispose !== "function") throw new TypeError("Object not disposable.");
    if (inner) dispose = /* @__PURE__ */ __name(function() {
      try {
        inner.call(this);
      } catch (e) {
        return Promise.reject(e);
      }
    }, "dispose");
    env.stack.push({ value, dispose, async });
  } else if (async) {
    env.stack.push({ async: true });
  }
  return value;
}
function __disposeResources(env) {
  function fail(e) {
    env.error = env.hasError ? new _SuppressedError(e, env.error, "An error was suppressed during disposal.") : e;
    env.hasError = true;
  }
  __name(fail, "fail");
  var r, s = 0;
  function next() {
    while (r = env.stack.pop()) {
      try {
        if (!r.async && s === 1) return s = 0, env.stack.push(r), Promise.resolve().then(next);
        if (r.dispose) {
          var result = r.dispose.call(r.value);
          if (r.async) return s |= 2, Promise.resolve(result).then(next, function(e) {
            fail(e);
            return next();
          });
        } else s |= 1;
      } catch (e) {
        fail(e);
      }
    }
    if (s === 1) return env.hasError ? Promise.reject(env.error) : Promise.resolve();
    if (env.hasError) throw env.error;
  }
  __name(next, "next");
  return next();
}
function __rewriteRelativeImportExtension(path2, preserveJsx, extraExtensions, ignoreCase) {
  if (typeof path2 === "string" && /^\.\.?\//.test(path2)) {
    if (extraExtensions) {
      for (var extension in extraExtensions) {
        var suffix = path2.slice(-extension.length);
        if (suffix === extension || ignoreCase && suffix.toLowerCase() === extension.toLowerCase()) {
          var output = extraExtensions[extension];
          return output === extension ? path2 : path2.slice(0, -extension.length) + output;
        }
      }
    }
    return path2.replace(/\.(tsx)$|((?:\.d)?)((?:\.[^./]+?)?)\.([cm]?)ts$/i, function(m, tsx, d, ext, cm) {
      return tsx ? preserveJsx ? ".jsx" : ".js" : d && (!ext || !cm) ? m : d + ext + "." + cm.toLowerCase() + "js";
    });
  }
  return path2;
}
var extendStatics, __assign, __createBinding, __setModuleDefault, ownKeys, _SuppressedError, tslib_es6_default;
var init_tslib_es6 = __esm({
  "node_modules/tslib/tslib.es6.mjs"() {
    extendStatics = /* @__PURE__ */ __name(function(d, b) {
      extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
        d2.__proto__ = b2;
      } || function(d2, b2) {
        for (var p in b2) if (Object.prototype.hasOwnProperty.call(b2, p)) d2[p] = b2[p];
      };
      return extendStatics(d, b);
    }, "extendStatics");
    __name(__extends, "__extends");
    __assign = /* @__PURE__ */ __name(function() {
      __assign = Object.assign || /* @__PURE__ */ __name(function __assign2(t) {
        for (var s, i2 = 1, n2 = arguments.length; i2 < n2; i2++) {
          s = arguments[i2];
          for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p)) t[p] = s[p];
        }
        return t;
      }, "__assign");
      return __assign.apply(this, arguments);
    }, "__assign");
    __name(__rest, "__rest");
    __name(__decorate, "__decorate");
    __name(__param, "__param");
    __name(__esDecorate, "__esDecorate");
    __name(__runInitializers, "__runInitializers");
    __name(__propKey, "__propKey");
    __name(__setFunctionName, "__setFunctionName");
    __name(__metadata, "__metadata");
    __name(__awaiter, "__awaiter");
    __name(__generator, "__generator");
    __createBinding = Object.create ? (function(o2, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: /* @__PURE__ */ __name(function() {
          return m[k];
        }, "get") };
      }
      Object.defineProperty(o2, k2, desc);
    }) : (function(o2, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o2[k2] = m[k];
    });
    __name(__exportStar, "__exportStar");
    __name(__values, "__values");
    __name(__read, "__read");
    __name(__spread, "__spread");
    __name(__spreadArrays, "__spreadArrays");
    __name(__spreadArray, "__spreadArray");
    __name(__await, "__await");
    __name(__asyncGenerator, "__asyncGenerator");
    __name(__asyncDelegator, "__asyncDelegator");
    __name(__asyncValues, "__asyncValues");
    __name(__makeTemplateObject, "__makeTemplateObject");
    __setModuleDefault = Object.create ? (function(o2, v) {
      Object.defineProperty(o2, "default", { enumerable: true, value: v });
    }) : function(o2, v) {
      o2["default"] = v;
    };
    ownKeys = /* @__PURE__ */ __name(function(o2) {
      ownKeys = Object.getOwnPropertyNames || function(o3) {
        var ar = [];
        for (var k in o3) if (Object.prototype.hasOwnProperty.call(o3, k)) ar[ar.length] = k;
        return ar;
      };
      return ownKeys(o2);
    }, "ownKeys");
    __name(__importStar, "__importStar");
    __name(__importDefault, "__importDefault");
    __name(__classPrivateFieldGet, "__classPrivateFieldGet");
    __name(__classPrivateFieldSet, "__classPrivateFieldSet");
    __name(__classPrivateFieldIn, "__classPrivateFieldIn");
    __name(__addDisposableResource, "__addDisposableResource");
    _SuppressedError = typeof SuppressedError === "function" ? SuppressedError : function(error, suppressed, message) {
      var e = new Error(message);
      return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
    };
    __name(__disposeResources, "__disposeResources");
    __name(__rewriteRelativeImportExtension, "__rewriteRelativeImportExtension");
    tslib_es6_default = {
      __extends,
      __assign,
      __rest,
      __decorate,
      __param,
      __esDecorate,
      __runInitializers,
      __propKey,
      __setFunctionName,
      __metadata,
      __awaiter,
      __generator,
      __createBinding,
      __exportStar,
      __values,
      __read,
      __spread,
      __spreadArrays,
      __spreadArray,
      __await,
      __asyncGenerator,
      __asyncDelegator,
      __asyncValues,
      __makeTemplateObject,
      __importStar,
      __importDefault,
      __classPrivateFieldGet,
      __classPrivateFieldSet,
      __classPrivateFieldIn,
      __addDisposableResource,
      __disposeResources,
      __rewriteRelativeImportExtension
    };
  }
});

// node_modules/adm-zip/util/constants.js
var require_constants = __commonJS({
  "node_modules/adm-zip/util/constants.js"(exports2, module2) {
    module2.exports = {
      /* The local file header */
      LOCHDR: 30,
      // LOC header size
      LOCSIG: 67324752,
      // "PK\003\004"
      LOCVER: 4,
      // version needed to extract
      LOCFLG: 6,
      // general purpose bit flag
      LOCHOW: 8,
      // compression method
      LOCTIM: 10,
      // modification time (2 bytes time, 2 bytes date)
      LOCCRC: 14,
      // uncompressed file crc-32 value
      LOCSIZ: 18,
      // compressed size
      LOCLEN: 22,
      // uncompressed size
      LOCNAM: 26,
      // filename length
      LOCEXT: 28,
      // extra field length
      /* The Data descriptor */
      EXTSIG: 134695760,
      // "PK\007\008"
      EXTHDR: 16,
      // EXT header size
      EXTCRC: 4,
      // uncompressed file crc-32 value
      EXTSIZ: 8,
      // compressed size
      EXTLEN: 12,
      // uncompressed size
      /* The central directory file header */
      CENHDR: 46,
      // CEN header size
      CENSIG: 33639248,
      // "PK\001\002"
      CENVEM: 4,
      // version made by
      CENVER: 6,
      // version needed to extract
      CENFLG: 8,
      // encrypt, decrypt flags
      CENHOW: 10,
      // compression method
      CENTIM: 12,
      // modification time (2 bytes time, 2 bytes date)
      CENCRC: 16,
      // uncompressed file crc-32 value
      CENSIZ: 20,
      // compressed size
      CENLEN: 24,
      // uncompressed size
      CENNAM: 28,
      // filename length
      CENEXT: 30,
      // extra field length
      CENCOM: 32,
      // file comment length
      CENDSK: 34,
      // volume number start
      CENATT: 36,
      // internal file attributes
      CENATX: 38,
      // external file attributes (host system dependent)
      CENOFF: 42,
      // LOC header offset
      /* The entries in the end of central directory */
      ENDHDR: 22,
      // END header size
      ENDSIG: 101010256,
      // "PK\005\006"
      ENDSUB: 8,
      // number of entries on this disk
      ENDTOT: 10,
      // total number of entries
      ENDSIZ: 12,
      // central directory size in bytes
      ENDOFF: 16,
      // offset of first CEN header
      ENDCOM: 20,
      // zip file comment length
      END64HDR: 20,
      // zip64 END header size
      END64SIG: 117853008,
      // zip64 Locator signature, "PK\006\007"
      END64START: 4,
      // number of the disk with the start of the zip64
      END64OFF: 8,
      // relative offset of the zip64 end of central directory
      END64NUMDISKS: 16,
      // total number of disks
      ZIP64SIG: 101075792,
      // zip64 signature, "PK\006\006"
      ZIP64HDR: 56,
      // zip64 record minimum size
      ZIP64LEAD: 12,
      // leading bytes at the start of the record, not counted by the value stored in ZIP64SIZE
      ZIP64SIZE: 4,
      // zip64 size of the central directory record
      ZIP64VEM: 12,
      // zip64 version made by
      ZIP64VER: 14,
      // zip64 version needed to extract
      ZIP64DSK: 16,
      // zip64 number of this disk
      ZIP64DSKDIR: 20,
      // number of the disk with the start of the record directory
      ZIP64SUB: 24,
      // number of entries on this disk
      ZIP64TOT: 32,
      // total number of entries
      ZIP64SIZB: 40,
      // zip64 central directory size in bytes
      ZIP64OFF: 48,
      // offset of start of central directory with respect to the starting disk number
      ZIP64EXTRA: 56,
      // extensible data sector
      /* Compression methods */
      STORED: 0,
      // no compression
      SHRUNK: 1,
      // shrunk
      REDUCED1: 2,
      // reduced with compression factor 1
      REDUCED2: 3,
      // reduced with compression factor 2
      REDUCED3: 4,
      // reduced with compression factor 3
      REDUCED4: 5,
      // reduced with compression factor 4
      IMPLODED: 6,
      // imploded
      // 7 reserved for Tokenizing compression algorithm
      DEFLATED: 8,
      // deflated
      ENHANCED_DEFLATED: 9,
      // enhanced deflated
      PKWARE: 10,
      // PKWare DCL imploded
      // 11 reserved by PKWARE
      BZIP2: 12,
      //  compressed using BZIP2
      // 13 reserved by PKWARE
      LZMA: 14,
      // LZMA
      // 15-17 reserved by PKWARE
      IBM_TERSE: 18,
      // compressed using IBM TERSE
      IBM_LZ77: 19,
      // IBM LZ77 z
      AES_ENCRYPT: 99,
      // WinZIP AES encryption method
      /* General purpose bit flag */
      // values can obtained with expression 2**bitnr
      FLG_ENC: 1,
      // Bit 0: encrypted file
      FLG_COMP1: 2,
      // Bit 1, compression option
      FLG_COMP2: 4,
      // Bit 2, compression option
      FLG_DESC: 8,
      // Bit 3, data descriptor
      FLG_ENH: 16,
      // Bit 4, enhanced deflating
      FLG_PATCH: 32,
      // Bit 5, indicates that the file is compressed patched data.
      FLG_STR: 64,
      // Bit 6, strong encryption (patented)
      // Bits 7-10: Currently unused.
      FLG_EFS: 2048,
      // Bit 11: Language encoding flag (EFS)
      // Bit 12: Reserved by PKWARE for enhanced compression.
      // Bit 13: encrypted the Central Directory (patented).
      // Bits 14-15: Reserved by PKWARE.
      FLG_MSK: 4096,
      // mask header values
      /* Load type */
      FILE: 2,
      BUFFER: 1,
      NONE: 0,
      /* 4.5 Extensible data fields */
      EF_ID: 0,
      EF_SIZE: 2,
      /* Header IDs */
      ID_ZIP64: 1,
      ID_AVINFO: 7,
      ID_PFS: 8,
      ID_OS2: 9,
      ID_NTFS: 10,
      ID_OPENVMS: 12,
      ID_UNIX: 13,
      ID_FORK: 14,
      ID_PATCH: 15,
      ID_X509_PKCS7: 20,
      ID_X509_CERTID_F: 21,
      ID_X509_CERTID_C: 22,
      ID_STRONGENC: 23,
      ID_RECORD_MGT: 24,
      ID_X509_PKCS7_RL: 25,
      ID_IBM1: 101,
      ID_IBM2: 102,
      ID_POSZIP: 18064,
      EF_ZIP64_OR_32: 4294967295,
      EF_ZIP64_OR_16: 65535,
      EF_ZIP64_SUNCOMP: 0,
      EF_ZIP64_SCOMP: 8,
      EF_ZIP64_RHO: 16,
      EF_ZIP64_DSN: 24
    };
  }
});

// node_modules/adm-zip/util/errors.js
var require_errors2 = __commonJS({
  "node_modules/adm-zip/util/errors.js"(exports2) {
    var errors = {
      /* Header error messages */
      INVALID_LOC: "Invalid LOC header (bad signature)",
      INVALID_CEN: "Invalid CEN header (bad signature)",
      INVALID_END: "Invalid END header (bad signature)",
      /* Descriptor */
      DESCRIPTOR_NOT_EXIST: "No descriptor present",
      DESCRIPTOR_UNKNOWN: "Unknown descriptor format",
      DESCRIPTOR_FAULTY: "Descriptor data is malformed",
      /* ZipEntry error messages*/
      NO_DATA: "Nothing to decompress",
      BAD_CRC: "CRC32 checksum failed {0}",
      MAX_OUTPUT_EXCEEDED: "Decompressed data exceeds the declared uncompressed size",
      FILE_IN_THE_WAY: "There is a file in the way: {0}",
      UNKNOWN_METHOD: "Invalid/unsupported compression method",
      /* Inflater error messages */
      AVAIL_DATA: "inflate::Available inflate data did not terminate",
      INVALID_DISTANCE: "inflate::Invalid literal/length or distance code in fixed or dynamic block",
      TO_MANY_CODES: "inflate::Dynamic block code description: too many length or distance codes",
      INVALID_REPEAT_LEN: "inflate::Dynamic block code description: repeat more than specified lengths",
      INVALID_REPEAT_FIRST: "inflate::Dynamic block code description: repeat lengths with no first length",
      INCOMPLETE_CODES: "inflate::Dynamic block code description: code lengths codes incomplete",
      INVALID_DYN_DISTANCE: "inflate::Dynamic block code description: invalid distance code lengths",
      INVALID_CODES_LEN: "inflate::Dynamic block code description: invalid literal/length code lengths",
      INVALID_STORE_BLOCK: "inflate::Stored block length did not match one's complement",
      INVALID_BLOCK_TYPE: "inflate::Invalid block type (type == 3)",
      /* ADM-ZIP error messages */
      CANT_EXTRACT_FILE: "Could not extract the file",
      CANT_OVERRIDE: "Target file already exists",
      DISK_ENTRY_TOO_LARGE: "Number of disk entries is too large",
      NO_ZIP: "No zip file was loaded",
      NO_ENTRY: "Entry doesn't exist",
      DUPLICATE_ENTRY: "Duplicate entry name {0}",
      DIRECTORY_CONTENT_ERROR: "A directory cannot have content",
      FILE_NOT_FOUND: 'File not found: "{0}"',
      NOT_IMPLEMENTED: "Not implemented",
      INVALID_FILENAME: "Invalid filename",
      INVALID_FORMAT: "Invalid or unsupported zip format. No END header found",
      ZIP64_VALUE_TOO_LARGE: "Zip64 value exceeds the maximum safe integer",
      INVALID_PASS_PARAM: "Incompatible password parameter",
      WRONG_PASSWORD: "Wrong Password",
      /* ADM-ZIP */
      COMMENT_TOO_LONG: "Comment is too long",
      // Comment can be max 65535 bytes long (NOTE: some non-US characters may take more space)
      EXTRA_FIELD_PARSE_ERROR: "Extra field parsing error"
    };
    function E(message) {
      return function(...args) {
        if (args.length) {
          message = message.replace(/\{(\d)\}/g, (_, n2) => args[n2] || "");
        }
        return new Error("ADM-ZIP: " + message);
      };
    }
    __name(E, "E");
    for (const msg of Object.keys(errors)) {
      exports2[msg] = E(errors[msg]);
    }
  }
});

// node_modules/adm-zip/util/utils.js
var require_utils = __commonJS({
  "node_modules/adm-zip/util/utils.js"(exports2, module2) {
    var fsystem = require("fs");
    var pth = require("path");
    var Constants = require_constants();
    var Errors = require_errors2();
    var isWin = typeof process === "object" && "win32" === process.platform;
    var is_Obj = /* @__PURE__ */ __name((obj) => typeof obj === "object" && obj !== null, "is_Obj");
    var crcTable = new Uint32Array(256).map((t, c3) => {
      for (let k = 0; k < 8; k++) {
        if ((c3 & 1) !== 0) {
          c3 = 3988292384 ^ c3 >>> 1;
        } else {
          c3 >>>= 1;
        }
      }
      return c3 >>> 0;
    });
    function Utils(opts) {
      this.sep = pth.sep;
      this.fs = fsystem;
      if (is_Obj(opts)) {
        if (is_Obj(opts.fs) && typeof opts.fs.statSync === "function") {
          this.fs = opts.fs;
        }
      }
    }
    __name(Utils, "Utils");
    module2.exports = Utils;
    Utils.prototype.makeDir = function(folder) {
      const self2 = this;
      function mkdirSync(fpath) {
        let resolvedPath = fpath.split(self2.sep)[0];
        fpath.split(self2.sep).forEach(function(name) {
          if (!name || name.substr(-1, 1) === ":") return;
          resolvedPath += self2.sep + name;
          var stat;
          try {
            stat = self2.fs.statSync(resolvedPath);
          } catch (e) {
            if (e.message && e.message.startsWith("ENOENT")) {
              self2.fs.mkdirSync(resolvedPath);
            } else {
              throw e;
            }
          }
          if (stat && stat.isFile()) throw Errors.FILE_IN_THE_WAY(`"${resolvedPath}"`);
        });
      }
      __name(mkdirSync, "mkdirSync");
      mkdirSync(folder);
    };
    Utils.prototype.writeFileTo = function(path2, content, overwrite, attr) {
      const self2 = this;
      if (self2.fs.existsSync(path2)) {
        if (!overwrite) return false;
        var stat = self2.fs.statSync(path2);
        if (stat.isDirectory()) {
          return false;
        }
      }
      var folder = pth.dirname(path2);
      if (!self2.fs.existsSync(folder)) {
        self2.makeDir(folder);
      }
      var fd;
      try {
        fd = self2.fs.openSync(path2, "w", 438);
      } catch (e) {
        self2.fs.chmodSync(path2, 438);
        fd = self2.fs.openSync(path2, "w", 438);
      }
      if (fd) {
        try {
          self2.fs.writeSync(fd, content, 0, content.length, 0);
        } finally {
          self2.fs.closeSync(fd);
        }
      }
      self2.fs.chmodSync(path2, attr || 438);
      return true;
    };
    Utils.prototype.writeFileToAsync = function(path2, content, overwrite, attr, callback) {
      if (typeof attr === "function") {
        callback = attr;
        attr = void 0;
      }
      const self2 = this;
      self2.fs.exists(path2, function(exist) {
        if (exist && !overwrite) return callback(false);
        self2.fs.stat(path2, function(err, stat) {
          if (exist && stat && stat.isDirectory()) {
            return callback(false);
          }
          var folder = pth.dirname(path2);
          self2.fs.exists(folder, function(exists) {
            if (!exists) {
              try {
                self2.makeDir(folder);
              } catch (e) {
                return callback(false);
              }
            }
            const writeToFd = /* @__PURE__ */ __name(function(fd) {
              self2.fs.write(fd, content, 0, content.length, 0, function(writeErr) {
                self2.fs.close(fd, function() {
                  if (writeErr) return callback(false);
                  self2.fs.chmod(path2, attr || 438, function() {
                    callback(true);
                  });
                });
              });
            }, "writeToFd");
            self2.fs.open(path2, "w", 438, function(err2, fd) {
              if (err2) {
                self2.fs.chmod(path2, 438, function() {
                  self2.fs.open(path2, "w", 438, function(retryErr, fd2) {
                    if (retryErr || !fd2) return callback(false);
                    writeToFd(fd2);
                  });
                });
              } else if (fd) {
                writeToFd(fd);
              } else {
                callback(false);
              }
            });
          });
        });
      });
    };
    Utils.prototype.assertPathSafe = function(root, target) {
      const self2 = this;
      if (typeof self2.fs.lstatSync !== "function") return;
      const resolvedRoot = pth.resolve(root);
      const resolvedTarget = pth.resolve(target);
      if (resolvedTarget === resolvedRoot) return;
      const rel = pth.relative(resolvedRoot, resolvedTarget);
      if (!rel || rel === ".." || rel.startsWith(".." + pth.sep) || pth.isAbsolute(rel)) return;
      let cur = resolvedRoot;
      for (const part of rel.split(pth.sep)) {
        if (!part || part === ".") continue;
        cur = pth.join(cur, part);
        let stat;
        try {
          stat = self2.fs.lstatSync(cur);
        } catch (e) {
          break;
        }
        if (stat.isSymbolicLink()) throw Errors.FILE_IN_THE_WAY(`"${cur}"`);
      }
    };
    Utils.prototype.findFiles = function(path2) {
      const self2 = this;
      const canLstat = typeof self2.fs.lstatSync === "function";
      const rootReal = self2.fs.realpathSync(path2);
      function escapesRoot(p) {
        if (!canLstat) return false;
        if (!self2.fs.lstatSync(p).isSymbolicLink()) return false;
        let real;
        try {
          real = self2.fs.realpathSync(p);
        } catch (e) {
          return true;
        }
        return !(real === rootReal || real.startsWith(rootReal + pth.sep));
      }
      __name(escapesRoot, "escapesRoot");
      function findSync(dir, pattern, recursive, visited) {
        if (typeof pattern === "boolean") {
          recursive = pattern;
          pattern = void 0;
        }
        let files = [];
        self2.fs.readdirSync(dir).forEach(function(file) {
          const path3 = pth.join(dir, file);
          if (escapesRoot(path3)) return;
          const stat = self2.fs.statSync(path3);
          if (!pattern || pattern.test(path3)) {
            files.push(pth.normalize(path3) + (stat.isDirectory() ? self2.sep : ""));
          }
          if (stat.isDirectory() && recursive) {
            const realDir = self2.fs.realpathSync(path3);
            if (!visited.has(realDir)) {
              visited.add(realDir);
              files = files.concat(findSync(path3, pattern, recursive, visited));
            }
          }
        });
        return files;
      }
      __name(findSync, "findSync");
      return findSync(path2, void 0, true, /* @__PURE__ */ new Set([rootReal]));
    };
    Utils.prototype.findFilesAsync = function(dir, cb) {
      const self2 = this;
      const results = [];
      let finished2 = false;
      const finish = /* @__PURE__ */ __name(function(err) {
        if (finished2) return;
        finished2 = true;
        cb(err, err ? void 0 : results);
      }, "finish");
      const canLstat = typeof self2.fs.lstat === "function";
      let rootReal = null;
      const escapesRoot = /* @__PURE__ */ __name(function(file, cb2) {
        if (!canLstat) return cb2(null, false);
        self2.fs.lstat(file, function(err, lst) {
          if (err) return cb2(err);
          if (!lst || !lst.isSymbolicLink()) return cb2(null, false);
          self2.fs.realpath(file, function(err2, real) {
            if (err2) return cb2(null, true);
            cb2(null, !(real === rootReal || real.startsWith(rootReal + pth.sep)));
          });
        });
      }, "escapesRoot");
      const walk = /* @__PURE__ */ __name(function(dir2, visited, done) {
        self2.fs.readdir(dir2, function(err, list) {
          if (err) return done(err);
          let pending = list.length;
          if (!pending) return done();
          list.forEach(function(name) {
            const file = pth.join(dir2, name);
            escapesRoot(file, function(err2, escapes) {
              if (err2) return done(err2);
              if (escapes) {
                if (!--pending) done();
                return;
              }
              self2.fs.stat(file, function(err3, stat) {
                if (err3) return done(err3);
                if (!stat) {
                  if (!--pending) done();
                  return;
                }
                results.push(pth.normalize(file) + (stat.isDirectory() ? self2.sep : ""));
                if (!stat.isDirectory()) {
                  if (!--pending) done();
                  return;
                }
                self2.fs.realpath(file, function(err4, realDir) {
                  if (err4) return done(err4);
                  if (visited.has(realDir)) {
                    if (!--pending) done();
                    return;
                  }
                  visited.add(realDir);
                  walk(file, visited, function(err5) {
                    if (err5) return done(err5);
                    if (!--pending) done();
                  });
                });
              });
            });
          });
        });
      }, "walk");
      self2.fs.realpath(dir, function(err, realDir) {
        if (err) return finish(err);
        rootReal = realDir;
        walk(dir, /* @__PURE__ */ new Set([realDir]), finish);
      });
    };
    Utils.prototype.getAttributes = function() {
    };
    Utils.prototype.setAttributes = function() {
    };
    Utils.crc32update = function(crc, byte) {
      return crcTable[(crc ^ byte) & 255] ^ crc >>> 8;
    };
    Utils.crc32 = function(buf) {
      if (typeof buf === "string") {
        buf = Buffer.from(buf, "utf8");
      }
      let len = buf.length;
      let crc = ~0;
      for (let off = 0; off < len; ) crc = Utils.crc32update(crc, buf[off++]);
      return ~crc >>> 0;
    };
    Utils.methodToString = function(method) {
      switch (method) {
        case Constants.STORED:
          return "STORED (" + method + ")";
        case Constants.DEFLATED:
          return "DEFLATED (" + method + ")";
        default:
          return "UNSUPPORTED (" + method + ")";
      }
    };
    Utils.canonical = function(path2) {
      if (!path2) return "";
      const safeSuffix = pth.posix.normalize("/" + path2.split("\\").join("/"));
      return pth.join(".", safeSuffix);
    };
    Utils.zipnamefix = function(path2) {
      if (!path2) return "";
      const safeSuffix = pth.posix.normalize("/" + path2.split("\\").join("/"));
      return pth.posix.join(".", safeSuffix);
    };
    Utils.findLast = function(arr, callback) {
      if (!Array.isArray(arr)) throw new TypeError("arr is not array");
      const len = arr.length >>> 0;
      for (let i2 = len - 1; i2 >= 0; i2--) {
        if (callback(arr[i2], i2, arr)) {
          return arr[i2];
        }
      }
      return void 0;
    };
    Utils.sanitize = function(prefix, name) {
      prefix = pth.resolve(pth.normalize(prefix));
      var parts = name.split("/");
      for (var i2 = 0, l = parts.length; i2 < l; i2++) {
        var path2 = pth.normalize(pth.join(prefix, parts.slice(i2, l).join(pth.sep)));
        if (path2 === prefix || path2.startsWith(prefix + pth.sep)) {
          return path2;
        }
      }
      return pth.normalize(pth.join(prefix, pth.basename(name)));
    };
    Utils.toBuffer = /* @__PURE__ */ __name(function toBuffer(input, encoder) {
      if (Buffer.isBuffer(input)) {
        return input;
      } else if (input instanceof Uint8Array) {
        return Buffer.from(input);
      } else {
        return typeof input === "string" ? encoder(input) : Buffer.alloc(0);
      }
    }, "toBuffer");
    Utils.readBigUInt64LE = function(buffer, index) {
      const lo = buffer.readUInt32LE(index);
      const hi = buffer.readUInt32LE(index + 4);
      const value = hi * 4294967296 + lo;
      if (value > Number.MAX_SAFE_INTEGER) {
        throw Errors.ZIP64_VALUE_TOO_LARGE();
      }
      return value;
    };
    Utils.writeBigUInt64LE = function(buffer, value, index) {
      const lo = value >>> 0;
      const hi = Math.floor(value / 4294967296) >>> 0;
      buffer.writeUInt32LE(lo, index);
      buffer.writeUInt32LE(hi, index + 4);
    };
    Utils.fromDOS2Date = function(val) {
      return new Date((val >> 25 & 127) + 1980, Math.max((val >> 21 & 15) - 1, 0), Math.max(val >> 16 & 31, 1), val >> 11 & 31, val >> 5 & 63, (val & 31) << 1);
    };
    Utils.fromDate2DOS = function(val) {
      let date = 0;
      let time = 0;
      if (val.getFullYear() > 1979) {
        date = (val.getFullYear() - 1980 & 127) << 9 | val.getMonth() + 1 << 5 | val.getDate();
        time = val.getHours() << 11 | val.getMinutes() << 5 | val.getSeconds() >> 1;
      }
      return date << 16 | time;
    };
    Utils.isWin = isWin;
    Utils.crcTable = crcTable;
  }
});

// node_modules/adm-zip/util/fattr.js
var require_fattr = __commonJS({
  "node_modules/adm-zip/util/fattr.js"(exports2, module2) {
    var pth = require("path");
    module2.exports = function(path2, { fs: fs3 }) {
      var _path = path2 || "", _obj = newAttr(), _stat = null;
      function newAttr() {
        return {
          directory: false,
          readonly: false,
          hidden: false,
          executable: false,
          mtime: 0,
          atime: 0
        };
      }
      __name(newAttr, "newAttr");
      if (_path && fs3.existsSync(_path)) {
        _stat = fs3.statSync(_path);
        _obj.directory = _stat.isDirectory();
        _obj.mtime = _stat.mtime;
        _obj.atime = _stat.atime;
        _obj.executable = (73 & _stat.mode) !== 0;
        _obj.readonly = (128 & _stat.mode) === 0;
        _obj.hidden = pth.basename(_path)[0] === ".";
      } else {
        console.warn("Invalid path: " + _path);
      }
      return {
        get directory() {
          return _obj.directory;
        },
        get readOnly() {
          return _obj.readonly;
        },
        get hidden() {
          return _obj.hidden;
        },
        get mtime() {
          return _obj.mtime;
        },
        get atime() {
          return _obj.atime;
        },
        get executable() {
          return _obj.executable;
        },
        decodeAttributes: /* @__PURE__ */ __name(function() {
        }, "decodeAttributes"),
        encodeAttributes: /* @__PURE__ */ __name(function() {
        }, "encodeAttributes"),
        toJSON: /* @__PURE__ */ __name(function() {
          return {
            path: _path,
            isDirectory: _obj.directory,
            isReadOnly: _obj.readonly,
            isHidden: _obj.hidden,
            isExecutable: _obj.executable,
            mTime: _obj.mtime,
            aTime: _obj.atime
          };
        }, "toJSON"),
        toString: /* @__PURE__ */ __name(function() {
          return JSON.stringify(this.toJSON(), null, "	");
        }, "toString")
      };
    };
  }
});

// node_modules/adm-zip/util/decoder.js
var require_decoder = __commonJS({
  "node_modules/adm-zip/util/decoder.js"(exports2, module2) {
    module2.exports = {
      efs: true,
      encode: /* @__PURE__ */ __name((data) => Buffer.from(data, "utf8"), "encode"),
      decode: /* @__PURE__ */ __name((data) => data.toString("utf8"), "decode")
    };
  }
});

// node_modules/adm-zip/util/index.js
var require_util = __commonJS({
  "node_modules/adm-zip/util/index.js"(exports2, module2) {
    module2.exports = require_utils();
    module2.exports.Constants = require_constants();
    module2.exports.Errors = require_errors2();
    module2.exports.FileAttr = require_fattr();
    module2.exports.decoder = require_decoder();
  }
});

// node_modules/adm-zip/headers/entryHeader.js
var require_entryHeader = __commonJS({
  "node_modules/adm-zip/headers/entryHeader.js"(exports2, module2) {
    var Utils = require_util();
    var Constants = Utils.Constants;
    module2.exports = function() {
      var _verMade = 20, _version = 10, _flags = 0, _method = 0, _time = 0, _crc = 0, _compressedSize = 0, _size = 0, _fnameLen = 0, _extraLen = 0, _comLen = 0, _diskStart = 0, _inattr = 0, _attr = 0, _offset = 0;
      _verMade |= Utils.isWin ? 2560 : 768;
      _flags |= Constants.FLG_EFS;
      const _localHeader = {
        extraLen: 0
      };
      const uint32 = /* @__PURE__ */ __name((val) => Math.max(0, val) >>> 0, "uint32");
      const uint16 = /* @__PURE__ */ __name((val) => Math.max(0, val) & 65535, "uint16");
      const uint8 = /* @__PURE__ */ __name((val) => Math.max(0, val) & 255, "uint8");
      _time = Utils.fromDate2DOS(/* @__PURE__ */ new Date());
      return {
        get made() {
          return _verMade;
        },
        set made(val) {
          _verMade = val;
        },
        get version() {
          return _version;
        },
        set version(val) {
          _version = val;
        },
        get flags() {
          return _flags;
        },
        set flags(val) {
          _flags = val;
        },
        get flags_efs() {
          return (_flags & Constants.FLG_EFS) > 0;
        },
        set flags_efs(val) {
          if (val) {
            _flags |= Constants.FLG_EFS;
          } else {
            _flags &= ~Constants.FLG_EFS;
          }
        },
        get flags_desc() {
          return (_flags & Constants.FLG_DESC) > 0;
        },
        set flags_desc(val) {
          if (val) {
            _flags |= Constants.FLG_DESC;
          } else {
            _flags &= ~Constants.FLG_DESC;
          }
        },
        get method() {
          return _method;
        },
        set method(val) {
          switch (val) {
            case Constants.STORED:
              this.version = 10;
              break;
            case Constants.DEFLATED:
            default:
              this.version = 20;
          }
          _method = val;
        },
        get time() {
          return Utils.fromDOS2Date(this.timeval);
        },
        set time(val) {
          val = new Date(val);
          this.timeval = Utils.fromDate2DOS(val);
        },
        get timeval() {
          return _time;
        },
        set timeval(val) {
          _time = uint32(val);
        },
        get timeHighByte() {
          return uint8(_time >>> 8);
        },
        get crc() {
          return _crc;
        },
        set crc(val) {
          _crc = uint32(val);
        },
        get compressedSize() {
          return _compressedSize;
        },
        set compressedSize(val) {
          _compressedSize = uint32(val);
        },
        get size() {
          return _size;
        },
        set size(val) {
          _size = uint32(val);
        },
        get fileNameLength() {
          return _fnameLen;
        },
        set fileNameLength(val) {
          _fnameLen = val;
        },
        get extraLength() {
          return _extraLen;
        },
        set extraLength(val) {
          _extraLen = val;
        },
        get extraLocalLength() {
          return _localHeader.extraLen;
        },
        set extraLocalLength(val) {
          _localHeader.extraLen = val;
        },
        get commentLength() {
          return _comLen;
        },
        set commentLength(val) {
          _comLen = val;
        },
        get diskNumStart() {
          return _diskStart;
        },
        set diskNumStart(val) {
          _diskStart = uint32(val);
        },
        get inAttr() {
          return _inattr;
        },
        set inAttr(val) {
          _inattr = uint32(val);
        },
        get attr() {
          return _attr;
        },
        set attr(val) {
          _attr = uint32(val);
        },
        // get Unix file permissions
        get fileAttr() {
          return (_attr || 0) >> 16 & 511;
        },
        get offset() {
          return _offset;
        },
        set offset(val) {
          _offset = uint32(val);
        },
        get encrypted() {
          return (_flags & Constants.FLG_ENC) === Constants.FLG_ENC;
        },
        get centralHeaderSize() {
          return Constants.CENHDR + _fnameLen + _extraLen + _comLen;
        },
        get realDataOffset() {
          return _offset + Constants.LOCHDR + _localHeader.fnameLen + _localHeader.extraLen;
        },
        get localHeader() {
          return _localHeader;
        },
        loadLocalHeaderFromBinary: /* @__PURE__ */ __name(function(input) {
          if (_offset < 0 || _offset + Constants.LOCHDR > input.length) {
            throw Utils.Errors.INVALID_LOC();
          }
          var data = input.slice(_offset, _offset + Constants.LOCHDR);
          if (data.readUInt32LE(0) !== Constants.LOCSIG) {
            throw Utils.Errors.INVALID_LOC();
          }
          _localHeader.version = data.readUInt16LE(Constants.LOCVER);
          _localHeader.flags = data.readUInt16LE(Constants.LOCFLG);
          _localHeader.flags_desc = (_localHeader.flags & Constants.FLG_DESC) > 0;
          _localHeader.method = data.readUInt16LE(Constants.LOCHOW);
          _localHeader.time = data.readUInt32LE(Constants.LOCTIM);
          _localHeader.crc = data.readUInt32LE(Constants.LOCCRC);
          _localHeader.compressedSize = data.readUInt32LE(Constants.LOCSIZ);
          _localHeader.size = data.readUInt32LE(Constants.LOCLEN);
          _localHeader.fnameLen = data.readUInt16LE(Constants.LOCNAM);
          _localHeader.extraLen = data.readUInt16LE(Constants.LOCEXT);
          const extraStart = _offset + Constants.LOCHDR + _localHeader.fnameLen;
          const extraEnd = extraStart + _localHeader.extraLen;
          return input.slice(extraStart, extraEnd);
        }, "loadLocalHeaderFromBinary"),
        loadFromBinary: /* @__PURE__ */ __name(function(data) {
          if (data.length !== Constants.CENHDR || data.readUInt32LE(0) !== Constants.CENSIG) {
            throw Utils.Errors.INVALID_CEN();
          }
          _verMade = data.readUInt16LE(Constants.CENVEM);
          _version = data.readUInt16LE(Constants.CENVER);
          _flags = data.readUInt16LE(Constants.CENFLG);
          _method = data.readUInt16LE(Constants.CENHOW);
          _time = data.readUInt32LE(Constants.CENTIM);
          _crc = data.readUInt32LE(Constants.CENCRC);
          _compressedSize = data.readUInt32LE(Constants.CENSIZ);
          _size = data.readUInt32LE(Constants.CENLEN);
          _fnameLen = data.readUInt16LE(Constants.CENNAM);
          _extraLen = data.readUInt16LE(Constants.CENEXT);
          _comLen = data.readUInt16LE(Constants.CENCOM);
          _diskStart = data.readUInt16LE(Constants.CENDSK);
          _inattr = data.readUInt16LE(Constants.CENATT);
          _attr = data.readUInt32LE(Constants.CENATX);
          _offset = data.readUInt32LE(Constants.CENOFF);
        }, "loadFromBinary"),
        localHeaderToBinary: /* @__PURE__ */ __name(function() {
          var data = Buffer.alloc(Constants.LOCHDR);
          data.writeUInt32LE(Constants.LOCSIG, 0);
          data.writeUInt16LE(_version, Constants.LOCVER);
          data.writeUInt16LE(_flags & ~Constants.FLG_DESC, Constants.LOCFLG);
          data.writeUInt16LE(_method, Constants.LOCHOW);
          data.writeUInt32LE(_time, Constants.LOCTIM);
          data.writeUInt32LE(_crc, Constants.LOCCRC);
          data.writeUInt32LE(_compressedSize, Constants.LOCSIZ);
          data.writeUInt32LE(_size, Constants.LOCLEN);
          data.writeUInt16LE(_fnameLen, Constants.LOCNAM);
          data.writeUInt16LE(_localHeader.extraLen, Constants.LOCEXT);
          return data;
        }, "localHeaderToBinary"),
        centralHeaderToBinary: /* @__PURE__ */ __name(function() {
          var data = Buffer.alloc(Constants.CENHDR + _fnameLen + _extraLen + _comLen);
          data.writeUInt32LE(Constants.CENSIG, 0);
          data.writeUInt16LE(_verMade, Constants.CENVEM);
          data.writeUInt16LE(_version, Constants.CENVER);
          data.writeUInt16LE(_flags & ~Constants.FLG_DESC, Constants.CENFLG);
          data.writeUInt16LE(_method, Constants.CENHOW);
          data.writeUInt32LE(_time, Constants.CENTIM);
          data.writeUInt32LE(_crc, Constants.CENCRC);
          data.writeUInt32LE(_compressedSize, Constants.CENSIZ);
          data.writeUInt32LE(_size, Constants.CENLEN);
          data.writeUInt16LE(_fnameLen, Constants.CENNAM);
          data.writeUInt16LE(_extraLen, Constants.CENEXT);
          data.writeUInt16LE(_comLen, Constants.CENCOM);
          data.writeUInt16LE(_diskStart, Constants.CENDSK);
          data.writeUInt16LE(_inattr, Constants.CENATT);
          data.writeUInt32LE(_attr, Constants.CENATX);
          data.writeUInt32LE(_offset, Constants.CENOFF);
          return data;
        }, "centralHeaderToBinary"),
        toJSON: /* @__PURE__ */ __name(function() {
          const bytes = /* @__PURE__ */ __name(function(nr) {
            return nr + " bytes";
          }, "bytes");
          return {
            made: _verMade,
            version: _version,
            flags: _flags,
            method: Utils.methodToString(_method),
            time: this.time,
            crc: "0x" + _crc.toString(16).toUpperCase(),
            compressedSize: bytes(_compressedSize),
            size: bytes(_size),
            fileNameLength: bytes(_fnameLen),
            extraLength: bytes(_extraLen),
            commentLength: bytes(_comLen),
            diskNumStart: _diskStart,
            inAttr: _inattr,
            attr: _attr,
            offset: _offset,
            centralHeaderSize: bytes(Constants.CENHDR + _fnameLen + _extraLen + _comLen)
          };
        }, "toJSON"),
        toString: /* @__PURE__ */ __name(function() {
          return JSON.stringify(this.toJSON(), null, "	");
        }, "toString")
      };
    };
  }
});

// node_modules/adm-zip/headers/mainHeader.js
var require_mainHeader = __commonJS({
  "node_modules/adm-zip/headers/mainHeader.js"(exports2, module2) {
    var Utils = require_util();
    var Constants = Utils.Constants;
    module2.exports = function() {
      var _volumeEntries = 0, _totalEntries = 0, _size = 0, _offset = 0, _commentLength = 0;
      const needsZip64 = /* @__PURE__ */ __name(() => _volumeEntries > Constants.EF_ZIP64_OR_16 || _totalEntries > Constants.EF_ZIP64_OR_16 || _size > Constants.EF_ZIP64_OR_32 || _offset > Constants.EF_ZIP64_OR_32, "needsZip64");
      return {
        get diskEntries() {
          return _volumeEntries;
        },
        set diskEntries(val) {
          _volumeEntries = _totalEntries = val;
        },
        get totalEntries() {
          return _totalEntries;
        },
        set totalEntries(val) {
          _totalEntries = _volumeEntries = val;
        },
        get size() {
          return _size;
        },
        set size(val) {
          _size = val;
        },
        get offset() {
          return _offset;
        },
        set offset(val) {
          _offset = val;
        },
        get commentLength() {
          return _commentLength;
        },
        set commentLength(val) {
          _commentLength = val;
        },
        get mainHeaderSize() {
          return (needsZip64() ? Constants.ZIP64HDR + Constants.END64HDR : 0) + Constants.ENDHDR + _commentLength;
        },
        loadFromBinary: /* @__PURE__ */ __name(function(data) {
          if ((data.length !== Constants.ENDHDR || data.readUInt32LE(0) !== Constants.ENDSIG) && (data.length < Constants.ZIP64HDR || data.readUInt32LE(0) !== Constants.ZIP64SIG)) {
            throw Utils.Errors.INVALID_END();
          }
          if (data.readUInt32LE(0) === Constants.ENDSIG) {
            _volumeEntries = data.readUInt16LE(Constants.ENDSUB);
            _totalEntries = data.readUInt16LE(Constants.ENDTOT);
            _size = data.readUInt32LE(Constants.ENDSIZ);
            _offset = data.readUInt32LE(Constants.ENDOFF);
            _commentLength = data.readUInt16LE(Constants.ENDCOM);
          } else {
            _volumeEntries = Utils.readBigUInt64LE(data, Constants.ZIP64SUB);
            _totalEntries = Utils.readBigUInt64LE(data, Constants.ZIP64TOT);
            _size = Utils.readBigUInt64LE(data, Constants.ZIP64SIZB);
            _offset = Utils.readBigUInt64LE(data, Constants.ZIP64OFF);
            _commentLength = 0;
          }
        }, "loadFromBinary"),
        toBinary: /* @__PURE__ */ __name(function() {
          if (!needsZip64()) {
            var b = Buffer.alloc(Constants.ENDHDR + _commentLength);
            b.writeUInt32LE(Constants.ENDSIG, 0);
            b.writeUInt32LE(0, 4);
            b.writeUInt16LE(_volumeEntries, Constants.ENDSUB);
            b.writeUInt16LE(_totalEntries, Constants.ENDTOT);
            b.writeUInt32LE(_size, Constants.ENDSIZ);
            b.writeUInt32LE(_offset, Constants.ENDOFF);
            b.writeUInt16LE(_commentLength, Constants.ENDCOM);
            b.fill(" ", Constants.ENDHDR);
            return b;
          }
          var b = Buffer.alloc(this.mainHeaderSize);
          let offset = 0;
          b.writeUInt32LE(Constants.ZIP64SIG, offset);
          Utils.writeBigUInt64LE(b, Constants.ZIP64HDR - Constants.ZIP64LEAD, offset + Constants.ZIP64SIZE);
          b.writeUInt16LE(45, offset + Constants.ZIP64VEM);
          b.writeUInt16LE(45, offset + Constants.ZIP64VER);
          b.writeUInt32LE(0, offset + Constants.ZIP64DSK);
          b.writeUInt32LE(0, offset + Constants.ZIP64DSKDIR);
          Utils.writeBigUInt64LE(b, _volumeEntries, offset + Constants.ZIP64SUB);
          Utils.writeBigUInt64LE(b, _totalEntries, offset + Constants.ZIP64TOT);
          Utils.writeBigUInt64LE(b, _size, offset + Constants.ZIP64SIZB);
          Utils.writeBigUInt64LE(b, _offset, offset + Constants.ZIP64OFF);
          const zip64EndOffset = _offset + _size;
          offset += Constants.ZIP64HDR;
          b.writeUInt32LE(Constants.END64SIG, offset);
          b.writeUInt32LE(0, offset + Constants.END64START);
          Utils.writeBigUInt64LE(b, zip64EndOffset, offset + Constants.END64OFF);
          b.writeUInt32LE(1, offset + Constants.END64NUMDISKS);
          offset += Constants.END64HDR;
          b.writeUInt32LE(Constants.ENDSIG, offset);
          b.writeUInt32LE(0, offset + 4);
          b.writeUInt16LE(Math.min(_volumeEntries, Constants.EF_ZIP64_OR_16), offset + Constants.ENDSUB);
          b.writeUInt16LE(Math.min(_totalEntries, Constants.EF_ZIP64_OR_16), offset + Constants.ENDTOT);
          b.writeUInt32LE(Math.min(_size, Constants.EF_ZIP64_OR_32), offset + Constants.ENDSIZ);
          b.writeUInt32LE(Math.min(_offset, Constants.EF_ZIP64_OR_32), offset + Constants.ENDOFF);
          b.writeUInt16LE(_commentLength, offset + Constants.ENDCOM);
          b.fill(" ", offset + Constants.ENDHDR);
          return b;
        }, "toBinary"),
        toJSON: /* @__PURE__ */ __name(function() {
          const offset = /* @__PURE__ */ __name(function(nr, len) {
            let offs = nr.toString(16).toUpperCase();
            while (offs.length < len) offs = "0" + offs;
            return "0x" + offs;
          }, "offset");
          return {
            diskEntries: _volumeEntries,
            totalEntries: _totalEntries,
            size: _size + " bytes",
            offset: offset(_offset, 4),
            commentLength: _commentLength
          };
        }, "toJSON"),
        toString: /* @__PURE__ */ __name(function() {
          return JSON.stringify(this.toJSON(), null, "	");
        }, "toString")
      };
    };
  }
});

// node_modules/adm-zip/headers/index.js
var require_headers = __commonJS({
  "node_modules/adm-zip/headers/index.js"(exports2) {
    exports2.EntryHeader = require_entryHeader();
    exports2.MainHeader = require_mainHeader();
  }
});

// node_modules/adm-zip/methods/deflater.js
var require_deflater = __commonJS({
  "node_modules/adm-zip/methods/deflater.js"(exports2, module2) {
    module2.exports = function(inbuf) {
      var zlib3 = require("zlib");
      var opts = { chunkSize: (parseInt(inbuf.length / 1024) + 1) * 1024 };
      return {
        deflate: /* @__PURE__ */ __name(function() {
          return zlib3.deflateRawSync(inbuf, opts);
        }, "deflate"),
        deflateAsync: /* @__PURE__ */ __name(function(callback) {
          var tmp = zlib3.createDeflateRaw(opts), parts = [], total = 0;
          tmp.on("data", function(data) {
            parts.push(data);
            total += data.length;
          });
          tmp.on("end", function() {
            var buf = Buffer.alloc(total), written = 0;
            buf.fill(0);
            for (var i2 = 0; i2 < parts.length; i2++) {
              var part = parts[i2];
              part.copy(buf, written);
              written += part.length;
            }
            callback && callback(buf);
          });
          tmp.end(inbuf);
        }, "deflateAsync")
      };
    };
  }
});

// node_modules/adm-zip/methods/inflater.js
var require_inflater = __commonJS({
  "node_modules/adm-zip/methods/inflater.js"(exports2, module2) {
    var version = +(process?.versions?.node ?? "").split(".")[0] || 0;
    var Errors = require_errors2();
    module2.exports = function(inbuf, expectedLength) {
      var zlib3 = require("zlib");
      const maxOutputLength = expectedLength > 0 ? expectedLength : 1;
      const option = version >= 15 ? { maxOutputLength } : {};
      return {
        inflate: /* @__PURE__ */ __name(function() {
          return zlib3.inflateRawSync(inbuf, option);
        }, "inflate"),
        inflateAsync: /* @__PURE__ */ __name(function(callback) {
          var tmp = zlib3.createInflateRaw(option), parts = [], total = 0, done = false;
          const fail = /* @__PURE__ */ __name(function(err) {
            if (done) return;
            done = true;
            tmp.destroy();
            callback && callback(Buffer.alloc(0), err);
          }, "fail");
          tmp.on("error", function(err) {
            fail(err);
          });
          tmp.on("data", function(data) {
            if (done) return;
            total += data.length;
            if (total > maxOutputLength) {
              return fail(Errors.MAX_OUTPUT_EXCEEDED());
            }
            parts.push(data);
          });
          tmp.on("end", function() {
            if (done) return;
            done = true;
            var buf = Buffer.alloc(total), written = 0;
            buf.fill(0);
            for (var i2 = 0; i2 < parts.length; i2++) {
              var part = parts[i2];
              part.copy(buf, written);
              written += part.length;
            }
            callback && callback(buf);
          });
          tmp.end(inbuf);
        }, "inflateAsync")
      };
    };
  }
});

// node_modules/adm-zip/methods/zipcrypto.js
var require_zipcrypto = __commonJS({
  "node_modules/adm-zip/methods/zipcrypto.js"(exports2, module2) {
    "use strict";
    var { randomFillSync } = require("crypto");
    var Errors = require_errors2();
    var crctable = new Uint32Array(256).map((t, crc) => {
      for (let j = 0; j < 8; j++) {
        if (0 !== (crc & 1)) {
          crc = crc >>> 1 ^ 3988292384;
        } else {
          crc >>>= 1;
        }
      }
      return crc >>> 0;
    });
    var uMul = /* @__PURE__ */ __name((a2, b) => Math.imul(a2, b) >>> 0, "uMul");
    var crc32update = /* @__PURE__ */ __name((pCrc32, bval) => {
      return crctable[(pCrc32 ^ bval) & 255] ^ pCrc32 >>> 8;
    }, "crc32update");
    var genSalt = /* @__PURE__ */ __name(() => {
      if ("function" === typeof randomFillSync) {
        return randomFillSync(Buffer.alloc(12));
      } else {
        return genSalt.node();
      }
    }, "genSalt");
    genSalt.node = () => {
      const salt = Buffer.alloc(12);
      const len = salt.length;
      for (let i2 = 0; i2 < len; i2++) salt[i2] = Math.random() * 256 & 255;
      return salt;
    };
    var config = {
      genSalt
    };
    function Initkeys(pw) {
      const pass = Buffer.isBuffer(pw) ? pw : Buffer.from(pw);
      this.keys = new Uint32Array([305419896, 591751049, 878082192]);
      for (let i2 = 0; i2 < pass.length; i2++) {
        this.updateKeys(pass[i2]);
      }
    }
    __name(Initkeys, "Initkeys");
    Initkeys.prototype.updateKeys = function(byteValue) {
      const keys2 = this.keys;
      keys2[0] = crc32update(keys2[0], byteValue);
      keys2[1] += keys2[0] & 255;
      keys2[1] = uMul(keys2[1], 134775813) + 1;
      keys2[2] = crc32update(keys2[2], keys2[1] >>> 24);
      return byteValue;
    };
    Initkeys.prototype.next = function() {
      const k = (this.keys[2] | 2) >>> 0;
      return uMul(k, k ^ 1) >> 8 & 255;
    };
    function make_decrypter(pwd) {
      const keys2 = new Initkeys(pwd);
      return function(data) {
        const result = Buffer.alloc(data.length);
        let pos = 0;
        for (let c3 of data) {
          result[pos++] = keys2.updateKeys(c3 ^ keys2.next());
        }
        return result;
      };
    }
    __name(make_decrypter, "make_decrypter");
    function make_encrypter(pwd) {
      const keys2 = new Initkeys(pwd);
      return function(data, result, pos = 0) {
        if (!result) result = Buffer.alloc(data.length);
        for (let c3 of data) {
          const k = keys2.next();
          result[pos++] = c3 ^ k;
          keys2.updateKeys(c3);
        }
        return result;
      };
    }
    __name(make_encrypter, "make_encrypter");
    function decrypt(data, header, pwd) {
      if (!data || !Buffer.isBuffer(data) || data.length < 12) {
        return Buffer.alloc(0);
      }
      const decrypter = make_decrypter(pwd);
      const salt = decrypter(data.slice(0, 12));
      const verifyByte = (header.flags & 8) === 8 ? header.timeHighByte : header.crc >>> 24;
      if (salt[11] !== verifyByte) {
        throw Errors.WRONG_PASSWORD();
      }
      return decrypter(data.slice(12));
    }
    __name(decrypt, "decrypt");
    function _salter(data) {
      if (Buffer.isBuffer(data) && data.length >= 12) {
        config.genSalt = function() {
          return data.slice(0, 12);
        };
      } else if (data === "node") {
        config.genSalt = genSalt.node;
      } else {
        config.genSalt = genSalt;
      }
    }
    __name(_salter, "_salter");
    function encrypt(data, header, pwd, oldlike = false) {
      if (data == null) data = Buffer.alloc(0);
      if (!Buffer.isBuffer(data)) data = Buffer.from(data.toString());
      const encrypter = make_encrypter(pwd);
      const salt = config.genSalt();
      salt[11] = header.crc >>> 24 & 255;
      if (oldlike) salt[10] = header.crc >>> 16 & 255;
      const result = Buffer.alloc(data.length + 12);
      encrypter(salt, result);
      return encrypter(data, result, 12);
    }
    __name(encrypt, "encrypt");
    module2.exports = { decrypt, encrypt, _salter };
  }
});

// node_modules/adm-zip/methods/index.js
var require_methods = __commonJS({
  "node_modules/adm-zip/methods/index.js"(exports2) {
    exports2.Deflater = require_deflater();
    exports2.Inflater = require_inflater();
    exports2.ZipCrypto = require_zipcrypto();
  }
});

// node_modules/adm-zip/zipEntry.js
var require_zipEntry = __commonJS({
  "node_modules/adm-zip/zipEntry.js"(exports2, module2) {
    var Utils = require_util();
    var Headers = require_headers();
    var Constants = Utils.Constants;
    var Methods = require_methods();
    module2.exports = function(options, input) {
      var _centralHeader = new Headers.EntryHeader(), _entryName = Buffer.alloc(0), _comment = Buffer.alloc(0), _isDirectory = false, uncompressedData = null, _extra = Buffer.alloc(0), _extralocal = Buffer.alloc(0), _efs = true;
      const opts = options;
      const decoder = typeof opts.decoder === "object" ? opts.decoder : Utils.decoder;
      _efs = decoder.hasOwnProperty("efs") ? decoder.efs : false;
      function getCompressedDataFromZip() {
        if (!input || !(input instanceof Uint8Array)) {
          return Buffer.alloc(0);
        }
        _extralocal = _centralHeader.loadLocalHeaderFromBinary(input);
        const dataOffset = _centralHeader.realDataOffset;
        const dataEnd = dataOffset + _centralHeader.compressedSize;
        if (dataOffset < 0 || dataEnd < dataOffset || dataEnd > input.length) {
          throw Utils.Errors.INVALID_LOC();
        }
        return input.slice(dataOffset, dataEnd);
      }
      __name(getCompressedDataFromZip, "getCompressedDataFromZip");
      function crc32OK(data) {
        const expectedCrc = _centralHeader.flags_desc || _centralHeader.localHeader.flags_desc ? _centralHeader.crc : _centralHeader.localHeader.crc;
        return Utils.crc32(data) === expectedCrc;
      }
      __name(crc32OK, "crc32OK");
      function decompress(async, callback, pass) {
        if (typeof callback === "undefined" && typeof async === "string") {
          pass = async;
          async = void 0;
        }
        if (_isDirectory) {
          if (async && callback) {
            callback(Buffer.alloc(0), Utils.Errors.DIRECTORY_CONTENT_ERROR());
          }
          return Buffer.alloc(0);
        }
        var compressedData;
        try {
          compressedData = getCompressedDataFromZip();
          if (compressedData.length === 0) {
            if (async && callback) callback(compressedData);
            return compressedData;
          }
          if (_centralHeader.encrypted) {
            if ("string" !== typeof pass && !Buffer.isBuffer(pass)) {
              throw Utils.Errors.INVALID_PASS_PARAM();
            }
            compressedData = Methods.ZipCrypto.decrypt(compressedData, _centralHeader, pass);
          }
        } catch (err) {
          if (async && callback) {
            callback(Buffer.alloc(0), err);
            return Buffer.alloc(0);
          }
          throw err;
        }
        var data;
        switch (_centralHeader.method) {
          case Utils.Constants.STORED:
            data = Buffer.alloc(compressedData.length);
            compressedData.copy(data);
            if (!crc32OK(data)) {
              if (async && callback) callback(data, Utils.Errors.BAD_CRC());
              throw Utils.Errors.BAD_CRC();
            } else {
              if (async && callback) callback(data);
              return data;
            }
          case Utils.Constants.DEFLATED:
            var inflater = new Methods.Inflater(compressedData, _centralHeader.size);
            if (!async) {
              data = inflater.inflate();
              if (!crc32OK(data)) {
                throw Utils.Errors.BAD_CRC(`"${decoder.decode(_entryName)}"`);
              }
              return data;
            } else {
              inflater.inflateAsync(function(result, err) {
                if (!callback) return;
                if (err) {
                  callback(Buffer.alloc(0), err);
                } else if (!crc32OK(result)) {
                  callback(result, Utils.Errors.BAD_CRC());
                } else {
                  callback(result);
                }
              });
            }
            break;
          default:
            if (async && callback) callback(Buffer.alloc(0), Utils.Errors.UNKNOWN_METHOD());
            throw Utils.Errors.UNKNOWN_METHOD();
        }
      }
      __name(decompress, "decompress");
      function compress(async, callback) {
        if ((!uncompressedData || !uncompressedData.length) && Buffer.isBuffer(input)) {
          if (async && callback) callback(getCompressedDataFromZip());
          return getCompressedDataFromZip();
        }
        if (uncompressedData.length && !_isDirectory) {
          var compressedData;
          switch (_centralHeader.method) {
            case Utils.Constants.STORED:
              _centralHeader.compressedSize = _centralHeader.size;
              compressedData = Buffer.alloc(uncompressedData.length);
              uncompressedData.copy(compressedData);
              if (async && callback) callback(compressedData);
              return compressedData;
            default:
            case Utils.Constants.DEFLATED:
              var deflater = new Methods.Deflater(uncompressedData);
              if (!async) {
                var deflated = deflater.deflate();
                _centralHeader.compressedSize = deflated.length;
                return deflated;
              } else {
                deflater.deflateAsync(function(data) {
                  compressedData = Buffer.alloc(data.length);
                  _centralHeader.compressedSize = data.length;
                  data.copy(compressedData);
                  callback && callback(compressedData);
                });
              }
              deflater = null;
              break;
          }
        } else if (async && callback) {
          callback(Buffer.alloc(0));
        } else {
          return Buffer.alloc(0);
        }
      }
      __name(compress, "compress");
      function readUInt64LE(buffer, offset) {
        return Utils.readBigUInt64LE(buffer, offset);
      }
      __name(readUInt64LE, "readUInt64LE");
      function parseExtra(data) {
        try {
          var offset = 0;
          var signature, size, part;
          while (offset + 4 < data.length) {
            signature = data.readUInt16LE(offset);
            offset += 2;
            size = data.readUInt16LE(offset);
            offset += 2;
            part = data.slice(offset, offset + size);
            offset += size;
            if (Constants.ID_ZIP64 === signature) {
              parseZip64ExtendedInformation(part);
            }
          }
        } catch (error) {
          throw Utils.Errors.EXTRA_FIELD_PARSE_ERROR();
        }
      }
      __name(parseExtra, "parseExtra");
      function parseZip64ExtendedInformation(data) {
        var size, compressedSize, offset, diskNumStart;
        if (data.length >= Constants.EF_ZIP64_SCOMP) {
          size = readUInt64LE(data, Constants.EF_ZIP64_SUNCOMP);
          if (_centralHeader.size === Constants.EF_ZIP64_OR_32) {
            _centralHeader.size = size;
          }
        }
        if (data.length >= Constants.EF_ZIP64_RHO) {
          compressedSize = readUInt64LE(data, Constants.EF_ZIP64_SCOMP);
          if (_centralHeader.compressedSize === Constants.EF_ZIP64_OR_32) {
            _centralHeader.compressedSize = compressedSize;
          }
        }
        if (data.length >= Constants.EF_ZIP64_DSN) {
          offset = readUInt64LE(data, Constants.EF_ZIP64_RHO);
          if (_centralHeader.offset === Constants.EF_ZIP64_OR_32) {
            _centralHeader.offset = offset;
          }
        }
        if (data.length >= Constants.EF_ZIP64_DSN + 4) {
          diskNumStart = data.readUInt32LE(Constants.EF_ZIP64_DSN);
          if (_centralHeader.diskNumStart === Constants.EF_ZIP64_OR_16) {
            _centralHeader.diskNumStart = diskNumStart;
          }
        }
      }
      __name(parseZip64ExtendedInformation, "parseZip64ExtendedInformation");
      return {
        get entryName() {
          return decoder.decode(_entryName);
        },
        get rawEntryName() {
          return _entryName;
        },
        set entryName(val) {
          _entryName = Utils.toBuffer(val, decoder.encode);
          var lastChar = _entryName[_entryName.length - 1];
          _isDirectory = lastChar === 47 || lastChar === 92;
          _centralHeader.fileNameLength = _entryName.length;
        },
        get efs() {
          if (typeof _efs === "function") {
            return _efs(this.entryName);
          } else {
            return _efs;
          }
        },
        get extra() {
          return _extra;
        },
        set extra(val) {
          _extra = val;
          _centralHeader.extraLength = val.length;
          parseExtra(val);
        },
        get comment() {
          return decoder.decode(_comment);
        },
        set comment(val) {
          _comment = Utils.toBuffer(val, decoder.encode);
          _centralHeader.commentLength = _comment.length;
          if (_comment.length > 65535) throw Utils.Errors.COMMENT_TOO_LONG();
        },
        get name() {
          const n2 = decoder.decode(_entryName);
          return _isDirectory ? n2.replace(/[/\\]$/, "").split("/").pop() : n2.split("/").pop();
        },
        get isDirectory() {
          return _isDirectory;
        },
        getCompressedData: /* @__PURE__ */ __name(function() {
          return compress(false, null);
        }, "getCompressedData"),
        getCompressedDataAsync: /* @__PURE__ */ __name(function(callback) {
          compress(true, callback);
        }, "getCompressedDataAsync"),
        setData: /* @__PURE__ */ __name(function(value) {
          uncompressedData = Utils.toBuffer(value, Utils.decoder.encode);
          if (!_isDirectory && uncompressedData.length) {
            _centralHeader.size = uncompressedData.length;
            _centralHeader.method = Utils.Constants.DEFLATED;
            _centralHeader.crc = Utils.crc32(value);
            _centralHeader.changed = true;
          } else {
            _centralHeader.method = Utils.Constants.STORED;
          }
        }, "setData"),
        getData: /* @__PURE__ */ __name(function(pass) {
          if (_centralHeader.changed) {
            return uncompressedData;
          } else {
            return decompress(false, null, pass);
          }
        }, "getData"),
        getDataAsync: /* @__PURE__ */ __name(function(callback, pass) {
          if (_centralHeader.changed) {
            callback(uncompressedData);
          } else {
            decompress(true, callback, pass);
          }
        }, "getDataAsync"),
        set attr(attr) {
          _centralHeader.attr = attr;
        },
        get attr() {
          return _centralHeader.attr;
        },
        set header(data) {
          _centralHeader.loadFromBinary(data);
        },
        get header() {
          return _centralHeader;
        },
        packCentralHeader: /* @__PURE__ */ __name(function() {
          _centralHeader.flags_efs = this.efs;
          _centralHeader.extraLength = _extra.length;
          var header = _centralHeader.centralHeaderToBinary();
          var addpos = Utils.Constants.CENHDR;
          _entryName.copy(header, addpos);
          addpos += _entryName.length;
          _extra.copy(header, addpos);
          addpos += _centralHeader.extraLength;
          _comment.copy(header, addpos);
          return header;
        }, "packCentralHeader"),
        packLocalHeader: /* @__PURE__ */ __name(function() {
          let addpos = 0;
          _centralHeader.flags_efs = this.efs;
          _centralHeader.extraLocalLength = _extralocal.length;
          const localHeaderBuf = _centralHeader.localHeaderToBinary();
          const localHeader = Buffer.alloc(localHeaderBuf.length + _entryName.length + _centralHeader.extraLocalLength);
          localHeaderBuf.copy(localHeader, addpos);
          addpos += localHeaderBuf.length;
          _entryName.copy(localHeader, addpos);
          addpos += _entryName.length;
          _extralocal.copy(localHeader, addpos);
          addpos += _extralocal.length;
          return localHeader;
        }, "packLocalHeader"),
        toJSON: /* @__PURE__ */ __name(function() {
          const bytes = /* @__PURE__ */ __name(function(nr) {
            return "<" + (nr && nr.length + " bytes buffer" || "null") + ">";
          }, "bytes");
          return {
            entryName: this.entryName,
            name: this.name,
            comment: this.comment,
            isDirectory: this.isDirectory,
            header: _centralHeader.toJSON(),
            compressedData: bytes(input),
            data: bytes(uncompressedData)
          };
        }, "toJSON"),
        toString: /* @__PURE__ */ __name(function() {
          return JSON.stringify(this.toJSON(), null, "	");
        }, "toString")
      };
    };
  }
});

// node_modules/adm-zip/zipFile.js
var require_zipFile = __commonJS({
  "node_modules/adm-zip/zipFile.js"(exports2, module2) {
    var ZipEntry = require_zipEntry();
    var Headers = require_headers();
    var Utils = require_util();
    module2.exports = function(inBuffer, options) {
      var entryList = [], entryTable = /* @__PURE__ */ Object.create(null), _comment = Buffer.alloc(0), mainHeader = new Headers.MainHeader(), loadedEntries = false;
      var password = null;
      const temporary = /* @__PURE__ */ new Set();
      const opts = options;
      const { noSort, decoder } = opts;
      if (inBuffer) {
        readMainHeader(opts.readEntries);
      } else {
        loadedEntries = true;
      }
      function makeTemporaryFolders() {
        const foldersList = /* @__PURE__ */ new Set();
        for (const elem of Object.keys(entryTable)) {
          const elements = elem.split("/");
          elements.pop();
          if (!elements.length) continue;
          for (let i2 = 0; i2 < elements.length; i2++) {
            const sub = elements.slice(0, i2 + 1).join("/") + "/";
            foldersList.add(sub);
          }
        }
        for (const elem of foldersList) {
          if (!(elem in entryTable)) {
            const tempfolder = new ZipEntry(opts);
            tempfolder.entryName = elem;
            tempfolder.attr = 16;
            tempfolder.temporary = true;
            entryList.push(tempfolder);
            entryTable[tempfolder.entryName] = tempfolder;
            temporary.add(tempfolder);
          }
        }
      }
      __name(makeTemporaryFolders, "makeTemporaryFolders");
      function readEntries() {
        loadedEntries = true;
        entryTable = /* @__PURE__ */ Object.create(null);
        if (mainHeader.diskEntries > (inBuffer.length - mainHeader.offset) / Utils.Constants.CENHDR) {
          throw Utils.Errors.DISK_ENTRY_TOO_LARGE();
        }
        entryList = new Array(mainHeader.diskEntries);
        var index = mainHeader.offset;
        for (var i2 = 0; i2 < entryList.length; i2++) {
          var tmp = index, entry = new ZipEntry(opts, inBuffer);
          entry.header = inBuffer.slice(tmp, tmp += Utils.Constants.CENHDR);
          entry.entryName = inBuffer.slice(tmp, tmp += entry.header.fileNameLength);
          if (entry.header.extraLength) {
            entry.extra = inBuffer.slice(tmp, tmp += entry.header.extraLength);
          }
          if (entry.header.commentLength) entry.comment = inBuffer.slice(tmp, tmp + entry.header.commentLength);
          index += entry.header.centralHeaderSize;
          if (entry.entryName in entryTable) {
            throw Utils.Errors.DUPLICATE_ENTRY(`"${entry.entryName}"`);
          }
          entryList[i2] = entry;
          entryTable[entry.entryName] = entry;
        }
        temporary.clear();
        makeTemporaryFolders();
      }
      __name(readEntries, "readEntries");
      function readMainHeader(readNow) {
        var i2 = inBuffer.length - Utils.Constants.ENDHDR, max = Math.max(0, i2 - 65535), n2 = max, endStart = inBuffer.length, endOffset = -1, commentEnd = 0;
        const trailingSpace = typeof opts.trailingSpace === "boolean" ? opts.trailingSpace : false;
        if (trailingSpace) max = 0;
        for (i2; i2 >= n2; i2--) {
          if (inBuffer[i2] !== 80) continue;
          if (inBuffer.readUInt32LE(i2) === Utils.Constants.ENDSIG) {
            endOffset = i2;
            commentEnd = i2;
            endStart = i2 + Utils.Constants.ENDHDR;
            n2 = i2 - Utils.Constants.END64HDR;
            continue;
          }
          if (inBuffer.readUInt32LE(i2) === Utils.Constants.END64SIG) {
            n2 = max;
            continue;
          }
          if (inBuffer.readUInt32LE(i2) === Utils.Constants.ZIP64SIG) {
            endOffset = i2;
            endStart = i2 + Utils.readBigUInt64LE(inBuffer, i2 + Utils.Constants.ZIP64SIZE) + Utils.Constants.ZIP64LEAD;
            break;
          }
        }
        if (endOffset == -1) throw Utils.Errors.INVALID_FORMAT();
        mainHeader.loadFromBinary(inBuffer.slice(endOffset, endStart));
        if (mainHeader.commentLength) {
          _comment = inBuffer.slice(commentEnd + Utils.Constants.ENDHDR);
        }
        if (readNow) readEntries();
      }
      __name(readMainHeader, "readMainHeader");
      function sortEntries() {
        if (entryList.length > 1 && !noSort) {
          entryList = entryList.map((entry) => ({ entry, key: entry.entryName.toLowerCase() })).sort((a2, b) => a2.key.localeCompare(b.key)).map((pair) => pair.entry);
        }
      }
      __name(sortEntries, "sortEntries");
      return {
        /**
         * Returns an array of ZipEntry objects existent in the current opened archive
         * @return Array
         */
        get entries() {
          if (!loadedEntries) {
            readEntries();
          }
          return entryList.filter((e) => !temporary.has(e));
        },
        /**
         * Archive comment
         * @return {String}
         */
        get comment() {
          return decoder.decode(_comment);
        },
        set comment(val) {
          _comment = Utils.toBuffer(val, decoder.encode);
          mainHeader.commentLength = _comment.length;
        },
        getEntryCount: /* @__PURE__ */ __name(function() {
          if (!loadedEntries) {
            return mainHeader.diskEntries;
          }
          return entryList.length;
        }, "getEntryCount"),
        forEach: /* @__PURE__ */ __name(function(callback) {
          this.entries.forEach(callback);
        }, "forEach"),
        /**
         * Returns a reference to the entry with the given name or null if entry is inexistent
         *
         * @param entryName
         * @return ZipEntry
         */
        getEntry: /* @__PURE__ */ __name(function(entryName) {
          if (!loadedEntries) {
            readEntries();
          }
          return entryTable[entryName] || null;
        }, "getEntry"),
        /**
         * Adds the given entry to the entry list
         *
         * @param entry
         */
        setEntry: /* @__PURE__ */ __name(function(entry) {
          if (!loadedEntries) {
            readEntries();
          }
          entryList.push(entry);
          entryTable[entry.entryName] = entry;
          mainHeader.totalEntries = entryList.length;
        }, "setEntry"),
        /**
         * Removes the file with the given name from the entry list.
         *
         * If the entry is a directory, then all nested files and directories will be removed
         * @param entryName
         * @returns {void}
         */
        deleteFile: /* @__PURE__ */ __name(function(entryName, withsubfolders = true) {
          if (!loadedEntries) {
            readEntries();
          }
          const entry = entryTable[entryName];
          const list = this.getEntryChildren(entry, withsubfolders).map((child) => child.entryName);
          list.forEach(this.deleteEntry);
        }, "deleteFile"),
        /**
         * Removes the entry with the given name from the entry list.
         *
         * @param {string} entryName
         * @returns {void}
         */
        deleteEntry: /* @__PURE__ */ __name(function(entryName) {
          if (!loadedEntries) {
            readEntries();
          }
          const entry = entryTable[entryName];
          const index = entryList.indexOf(entry);
          if (index >= 0) {
            entryList.splice(index, 1);
            delete entryTable[entryName];
            mainHeader.totalEntries = entryList.length;
          }
        }, "deleteEntry"),
        /**
         *  Iterates and returns all nested files and directories of the given entry
         *
         * @param entry
         * @return Array
         */
        getEntryChildren: /* @__PURE__ */ __name(function(entry, subfolders = true) {
          if (!loadedEntries) {
            readEntries();
          }
          if (typeof entry === "object") {
            if (entry.isDirectory && subfolders) {
              const list = [];
              const name = entry.entryName;
              for (const zipEntry of entryList) {
                if (zipEntry.entryName.startsWith(name)) {
                  list.push(zipEntry);
                }
              }
              return list;
            } else {
              return [entry];
            }
          }
          return [];
        }, "getEntryChildren"),
        /**
         *  How many child elements entry has
         *
         * @param {ZipEntry} entry
         * @return {integer}
         */
        getChildCount: /* @__PURE__ */ __name(function(entry) {
          if (entry && entry.isDirectory) {
            const list = this.getEntryChildren(entry);
            return list.includes(entry) ? list.length - 1 : list.length;
          }
          return 0;
        }, "getChildCount"),
        /**
         * Returns the zip file
         *
         * @return Buffer
         */
        compressToBuffer: /* @__PURE__ */ __name(function() {
          if (!loadedEntries) {
            readEntries();
          }
          sortEntries();
          const dataBlock = [];
          const headerBlocks = [];
          let totalSize = 0;
          let dindex = 0;
          mainHeader.size = 0;
          mainHeader.offset = 0;
          let totalEntries = 0;
          for (const entry of this.entries) {
            const compressedData = entry.getCompressedData();
            entry.header.offset = dindex;
            const localHeader = entry.packLocalHeader();
            const dataLength = localHeader.length + compressedData.length;
            dindex += dataLength;
            dataBlock.push(localHeader);
            dataBlock.push(compressedData);
            const centralHeader = entry.packCentralHeader();
            headerBlocks.push(centralHeader);
            mainHeader.size += centralHeader.length;
            totalSize += dataLength + centralHeader.length;
            totalEntries++;
          }
          totalSize += mainHeader.mainHeaderSize;
          mainHeader.offset = dindex;
          mainHeader.totalEntries = totalEntries;
          dindex = 0;
          const outBuffer = Buffer.alloc(totalSize);
          for (const content of dataBlock) {
            content.copy(outBuffer, dindex);
            dindex += content.length;
          }
          for (const content of headerBlocks) {
            content.copy(outBuffer, dindex);
            dindex += content.length;
          }
          const mh = mainHeader.toBinary();
          if (_comment) {
            _comment.copy(mh, mh.length - _comment.length);
          }
          mh.copy(outBuffer, dindex);
          inBuffer = outBuffer;
          loadedEntries = false;
          return outBuffer;
        }, "compressToBuffer"),
        toAsyncBuffer: /* @__PURE__ */ __name(function(onSuccess, onFail, onItemStart, onItemEnd) {
          try {
            if (!loadedEntries) {
              readEntries();
            }
            sortEntries();
            const dataBlock = [];
            const centralHeaders = [];
            let totalSize = 0;
            let dindex = 0;
            let totalEntries = 0;
            mainHeader.size = 0;
            mainHeader.offset = 0;
            const compress2Buffer = /* @__PURE__ */ __name(function(entryLists) {
              if (entryLists.length > 0) {
                const entry = entryLists.shift();
                const name = entry.entryName + entry.extra.toString();
                if (onItemStart) onItemStart(name);
                entry.getCompressedDataAsync(function(compressedData) {
                  if (onItemEnd) onItemEnd(name);
                  entry.header.offset = dindex;
                  const localHeader = entry.packLocalHeader();
                  const dataLength = localHeader.length + compressedData.length;
                  dindex += dataLength;
                  dataBlock.push(localHeader);
                  dataBlock.push(compressedData);
                  const centalHeader = entry.packCentralHeader();
                  centralHeaders.push(centalHeader);
                  mainHeader.size += centalHeader.length;
                  totalSize += dataLength + centalHeader.length;
                  totalEntries++;
                  compress2Buffer(entryLists);
                });
              } else {
                totalSize += mainHeader.mainHeaderSize;
                mainHeader.offset = dindex;
                mainHeader.totalEntries = totalEntries;
                dindex = 0;
                const outBuffer = Buffer.alloc(totalSize);
                dataBlock.forEach(function(content) {
                  content.copy(outBuffer, dindex);
                  dindex += content.length;
                });
                centralHeaders.forEach(function(content) {
                  content.copy(outBuffer, dindex);
                  dindex += content.length;
                });
                const mh = mainHeader.toBinary();
                if (_comment) {
                  _comment.copy(mh, mh.length - _comment.length);
                }
                mh.copy(outBuffer, dindex);
                inBuffer = outBuffer;
                loadedEntries = false;
                onSuccess(outBuffer);
              }
            }, "compress2Buffer");
            compress2Buffer(Array.from(this.entries));
          } catch (e) {
            onFail(e);
          }
        }, "toAsyncBuffer")
      };
    };
  }
});

// node_modules/adm-zip/adm-zip.js
var require_adm_zip = __commonJS({
  "node_modules/adm-zip/adm-zip.js"(exports2, module2) {
    var Utils = require_util();
    var pth = require("path");
    var ZipEntry = require_zipEntry();
    var ZipFile = require_zipFile();
    var get_Bool = /* @__PURE__ */ __name((...val) => Utils.findLast(val, (c3) => typeof c3 === "boolean"), "get_Bool");
    var get_Str = /* @__PURE__ */ __name((...val) => Utils.findLast(val, (c3) => typeof c3 === "string"), "get_Str");
    var get_Fun = /* @__PURE__ */ __name((...val) => Utils.findLast(val, (c3) => typeof c3 === "function"), "get_Fun");
    var defaultOptions2 = {
      // option "noSort" : if true it disables files sorting
      noSort: false,
      // read entries during load (initial loading may be slower)
      readEntries: false,
      // default method is none
      method: Utils.Constants.NONE,
      // file system
      fs: null
    };
    module2.exports = function(input, options) {
      let inBuffer = null;
      const opts = Object.assign(/* @__PURE__ */ Object.create(null), defaultOptions2);
      if (input && "object" === typeof input) {
        if (!(input instanceof Uint8Array)) {
          Object.assign(opts, input);
          input = opts.input ? opts.input : void 0;
          if (opts.input) delete opts.input;
        }
        if (Buffer.isBuffer(input)) {
          inBuffer = input;
          opts.method = Utils.Constants.BUFFER;
          input = void 0;
        }
      }
      Object.assign(opts, options);
      const filetools = new Utils(opts);
      const applyDirAttributes = /* @__PURE__ */ __name((dirEntries) => {
        dirEntries.filter((d) => d.attr).sort((a2, b) => b.path.length - a2.path.length).forEach((d) => filetools.fs.chmodSync(d.path, d.attr));
      }, "applyDirAttributes");
      if (typeof opts.decoder !== "object" || typeof opts.decoder.encode !== "function" || typeof opts.decoder.decode !== "function") {
        opts.decoder = Utils.decoder;
      }
      if (input && "string" === typeof input) {
        if (filetools.fs.existsSync(input)) {
          opts.method = Utils.Constants.FILE;
          opts.filename = input;
          inBuffer = filetools.fs.readFileSync(input);
        } else {
          throw Utils.Errors.INVALID_FILENAME();
        }
      }
      const _zip = new ZipFile(inBuffer, opts);
      const { canonical, sanitize, zipnamefix } = Utils;
      function getEntry(entry) {
        if (entry && _zip) {
          var item;
          if (typeof entry === "string") item = _zip.getEntry(pth.posix.normalize(entry));
          if (typeof entry === "object" && typeof entry.entryName !== "undefined" && typeof entry.header !== "undefined") item = _zip.getEntry(entry.entryName);
          if (item) {
            return item;
          }
        }
        return null;
      }
      __name(getEntry, "getEntry");
      function fixPath(zipPath) {
        const { join, normalize, sep } = pth.posix;
        return join(pth.isAbsolute(zipPath) ? "/" : ".", normalize(sep + zipPath.split("\\").join(sep) + sep));
      }
      __name(fixPath, "fixPath");
      function filenameFilter(filterfn) {
        if (filterfn instanceof RegExp) {
          return /* @__PURE__ */ (function(rx) {
            return function(filename) {
              return rx.test(filename);
            };
          })(filterfn);
        } else if ("function" !== typeof filterfn) {
          return () => true;
        }
        return filterfn;
      }
      __name(filenameFilter, "filenameFilter");
      const relativePath = /* @__PURE__ */ __name((local, entry) => {
        let lastChar = entry.slice(-1);
        lastChar = lastChar === filetools.sep ? filetools.sep : "";
        return pth.relative(local, entry) + lastChar;
      }, "relativePath");
      return {
        /**
         * Extracts the given entry from the archive and returns the content as a Buffer object
         * @param {ZipEntry|string} entry ZipEntry object or String with the full path of the entry
         * @param {Buffer|string} [pass] - password
         * @return Buffer or Null in case of error
         */
        readFile: /* @__PURE__ */ __name(function(entry, pass) {
          var item = getEntry(entry);
          return item && item.getData(pass) || null;
        }, "readFile"),
        /**
         * Returns how many child elements has on entry (directories) on files it is always 0
         * @param {ZipEntry|string} entry ZipEntry object or String with the full path of the entry
         * @returns {integer}
         */
        childCount: /* @__PURE__ */ __name(function(entry) {
          const item = getEntry(entry);
          if (item) {
            return _zip.getChildCount(item);
          }
        }, "childCount"),
        /**
         * Asynchronous readFile
         * @param {ZipEntry|string} entry ZipEntry object or String with the full path of the entry
         * @param {callback} callback
         *
         * @return Buffer or Null in case of error
         */
        readFileAsync: /* @__PURE__ */ __name(function(entry, callback) {
          var item = getEntry(entry);
          if (item) {
            item.getDataAsync(callback);
          } else {
            callback(null, "getEntry failed for:" + entry);
          }
        }, "readFileAsync"),
        /**
         * Extracts the given entry from the archive and returns the content as plain text in the given encoding
         * @param {ZipEntry|string} entry - ZipEntry object or String with the full path of the entry
         * @param {string} encoding - Optional. If no encoding is specified utf8 is used
         *
         * @return String
         */
        readAsText: /* @__PURE__ */ __name(function(entry, encoding) {
          var item = getEntry(entry);
          if (item) {
            var data = item.getData();
            if (data && data.length) {
              return data.toString(encoding || "utf8");
            }
          }
          return "";
        }, "readAsText"),
        /**
         * Asynchronous readAsText
         * @param {ZipEntry|string} entry ZipEntry object or String with the full path of the entry
         * @param {callback} callback
         * @param {string} [encoding] - Optional. If no encoding is specified utf8 is used
         *
         * @return String
         */
        readAsTextAsync: /* @__PURE__ */ __name(function(entry, callback, encoding) {
          var item = getEntry(entry);
          if (item) {
            item.getDataAsync(function(data, err) {
              if (err) {
                callback(data, err);
                return;
              }
              if (data && data.length) {
                callback(data.toString(encoding || "utf8"));
              } else {
                callback("");
              }
            });
          } else {
            callback("");
          }
        }, "readAsTextAsync"),
        /**
         * Remove the entry from the file or the entry and all it's nested directories and files if the given entry is a directory
         *
         * @param {ZipEntry|string} entry
         * @param {boolean} withsubfolders
         * @returns {void}
         */
        deleteFile: /* @__PURE__ */ __name(function(entry, withsubfolders = true) {
          var item = getEntry(entry);
          if (item) {
            _zip.deleteFile(item.entryName, withsubfolders);
          }
        }, "deleteFile"),
        /**
         * Remove the entry from the file or directory without affecting any nested entries
         *
         * @param {ZipEntry|string} entry
         * @returns {void}
         */
        deleteEntry: /* @__PURE__ */ __name(function(entry) {
          var item = getEntry(entry);
          if (item) {
            _zip.deleteEntry(item.entryName);
          }
        }, "deleteEntry"),
        /**
         * Adds a comment to the zip. The zip must be rewritten after adding the comment.
         *
         * @param {string} comment
         */
        addZipComment: /* @__PURE__ */ __name(function(comment) {
          _zip.comment = comment;
        }, "addZipComment"),
        /**
         * Returns the zip comment
         *
         * @return String
         */
        getZipComment: /* @__PURE__ */ __name(function() {
          return _zip.comment || "";
        }, "getZipComment"),
        /**
         * Adds a comment to a specified zipEntry. The zip must be rewritten after adding the comment
         * The comment cannot exceed 65535 characters in length
         *
         * @param {ZipEntry} entry
         * @param {string} comment
         */
        addZipEntryComment: /* @__PURE__ */ __name(function(entry, comment) {
          var item = getEntry(entry);
          if (item) {
            item.comment = comment;
          }
        }, "addZipEntryComment"),
        /**
         * Returns the comment of the specified entry
         *
         * @param {ZipEntry} entry
         * @return String
         */
        getZipEntryComment: /* @__PURE__ */ __name(function(entry) {
          var item = getEntry(entry);
          if (item) {
            return item.comment || "";
          }
          return "";
        }, "getZipEntryComment"),
        /**
         * Updates the content of an existing entry inside the archive. The zip must be rewritten after updating the content
         *
         * @param {ZipEntry} entry
         * @param {Buffer} content
         */
        updateFile: /* @__PURE__ */ __name(function(entry, content) {
          var item = getEntry(entry);
          if (item) {
            item.setData(content);
          }
        }, "updateFile"),
        /**
         * Adds a file from the disk to the archive
         *
         * @param {string} localPath File to add to zip
         * @param {string} [zipPath] Optional path inside the zip
         * @param {string} [zipName] Optional name for the file
         * @param {string} [comment] Optional file comment
         */
        addLocalFile: /* @__PURE__ */ __name(function(localPath, zipPath, zipName, comment) {
          if (filetools.fs.existsSync(localPath)) {
            zipPath = zipPath ? fixPath(zipPath) : "";
            const p = pth.win32.basename(pth.win32.normalize(localPath));
            zipPath += zipName ? zipName : p;
            const _attr = filetools.fs.statSync(localPath);
            const data = _attr.isFile() ? filetools.fs.readFileSync(localPath) : Buffer.alloc(0);
            if (_attr.isDirectory()) zipPath += filetools.sep;
            this.addFile(zipPath, data, comment, _attr);
          } else {
            throw Utils.Errors.FILE_NOT_FOUND(localPath);
          }
        }, "addLocalFile"),
        /**
         * Callback for showing if everything was done.
         *
         * @callback doneCallback
         * @param {Error} err - Error object
         * @param {boolean} done - was request fully completed
         */
        /**
         * Adds a file from the disk to the archive
         *
         * @param {(object|string)} options - options object, if it is string it us used as localPath.
         * @param {string} options.localPath - Local path to the file.
         * @param {string} [options.comment] - Optional file comment.
         * @param {string} [options.zipPath] - Optional path inside the zip
         * @param {string} [options.zipName] - Optional name for the file
         * @param {doneCallback} callback - The callback that handles the response.
         */
        addLocalFileAsync: /* @__PURE__ */ __name(function(options2, callback) {
          options2 = typeof options2 === "object" ? options2 : { localPath: options2 };
          const localPath = pth.resolve(options2.localPath);
          const { comment } = options2;
          let { zipPath, zipName } = options2;
          const self2 = this;
          filetools.fs.stat(localPath, function(err, stats) {
            if (err) return callback(err, false);
            zipPath = zipPath ? fixPath(zipPath) : "";
            const p = pth.win32.basename(pth.win32.normalize(localPath));
            zipPath += zipName ? zipName : p;
            if (stats.isFile()) {
              filetools.fs.readFile(localPath, function(err2, data) {
                if (err2) return callback(err2, false);
                self2.addFile(zipPath, data, comment, stats);
                return setImmediate(callback, void 0, true);
              });
            } else if (stats.isDirectory()) {
              zipPath += filetools.sep;
              self2.addFile(zipPath, Buffer.alloc(0), comment, stats);
              return setImmediate(callback, void 0, true);
            }
          });
        }, "addLocalFileAsync"),
        /**
         * Adds a local directory and all its nested files and directories to the archive
         *
         * @param {string} localPath - local path to the folder
         * @param {string} [zipPath] - optional path inside zip
         * @param {(RegExp|function)} [filter] - optional RegExp or Function if files match will be included.
         */
        addLocalFolder: /* @__PURE__ */ __name(function(localPath, zipPath, filter) {
          filter = filenameFilter(filter);
          zipPath = zipPath ? fixPath(zipPath) : "";
          localPath = pth.normalize(localPath);
          if (filetools.fs.existsSync(localPath)) {
            const items = filetools.findFiles(localPath);
            const self2 = this;
            if (items.length) {
              for (const filepath of items) {
                const p = pth.join(zipPath, relativePath(localPath, filepath));
                if (filter(p)) {
                  self2.addLocalFile(filepath, pth.dirname(p));
                }
              }
            }
          } else {
            throw Utils.Errors.FILE_NOT_FOUND(localPath);
          }
        }, "addLocalFolder"),
        /**
         * Asynchronous addLocalFolder
         * @param {string} localPath
         * @param {callback} callback
         * @param {string} [zipPath] optional path inside zip
         * @param {RegExp|function} [filter] optional RegExp or Function if files match will
         *               be included.
         */
        addLocalFolderAsync: /* @__PURE__ */ __name(function(localPath, callback, zipPath, filter) {
          filter = filenameFilter(filter);
          zipPath = zipPath ? fixPath(zipPath) : "";
          localPath = pth.normalize(localPath);
          var self2 = this;
          filetools.fs.open(localPath, "r", function(err) {
            if (err && err.code === "ENOENT") {
              callback(void 0, Utils.Errors.FILE_NOT_FOUND(localPath));
            } else if (err) {
              callback(void 0, err);
            } else {
              var items = filetools.findFiles(localPath);
              var i2 = -1;
              var next = /* @__PURE__ */ __name(function() {
                i2 += 1;
                if (i2 < items.length) {
                  var filepath = items[i2];
                  var p = relativePath(localPath, filepath).split("\\").join("/");
                  p = p.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7E]/g, "");
                  if (filter(p)) {
                    filetools.fs.stat(filepath, function(er0, stats) {
                      if (er0) callback(void 0, er0);
                      if (stats.isFile()) {
                        filetools.fs.readFile(filepath, function(er1, data) {
                          if (er1) {
                            callback(void 0, er1);
                          } else {
                            self2.addFile(zipPath + p, data, "", stats);
                            next();
                          }
                        });
                      } else {
                        self2.addFile(zipPath + p + "/", Buffer.alloc(0), "", stats);
                        next();
                      }
                    });
                  } else {
                    process.nextTick(() => {
                      next();
                    });
                  }
                } else {
                  callback(true, void 0);
                }
              }, "next");
              next();
            }
          });
        }, "addLocalFolderAsync"),
        /**
         * Adds a local directory and all its nested files and directories to the archive
         *
         * @param {object | string} options - options object, if it is string it us used as localPath.
         * @param {string} options.localPath - Local path to the folder.
         * @param {string} [options.zipPath] - optional path inside zip.
         * @param {RegExp|function} [options.filter] - optional RegExp or Function if files match will be included.
         * @param {function|string} [options.namefix] - optional function to help fix filename
         * @param {doneCallback} callback - The callback that handles the response.
         *
         */
        addLocalFolderAsync2: /* @__PURE__ */ __name(function(options2, callback) {
          const self2 = this;
          options2 = typeof options2 === "object" ? options2 : { localPath: options2 };
          const localPath = pth.resolve(options2.localPath);
          let { zipPath, filter, namefix } = options2;
          if (filter instanceof RegExp) {
            filter = /* @__PURE__ */ (function(rx) {
              return function(filename) {
                return rx.test(filename);
              };
            })(filter);
          } else if ("function" !== typeof filter) {
            filter = /* @__PURE__ */ __name(function() {
              return true;
            }, "filter");
          }
          zipPath = zipPath ? fixPath(zipPath) : "";
          if (namefix === "latin1") {
            namefix = /* @__PURE__ */ __name((str) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7E]/g, ""), "namefix");
          }
          if (typeof namefix !== "function") namefix = /* @__PURE__ */ __name((str) => str, "namefix");
          const relPathFix = /* @__PURE__ */ __name((entry) => pth.join(zipPath, namefix(relativePath(localPath, entry))), "relPathFix");
          const fileNameFix = /* @__PURE__ */ __name((entry) => pth.win32.basename(pth.win32.normalize(namefix(entry))), "fileNameFix");
          filetools.fs.open(localPath, "r", function(err) {
            if (err && err.code === "ENOENT") {
              callback(Utils.Errors.FILE_NOT_FOUND(localPath), false);
            } else if (err) {
              callback(err, false);
            } else {
              filetools.findFilesAsync(localPath, function(err2, fileEntries) {
                if (err2) return callback(err2, false);
                fileEntries = fileEntries.filter((dir) => filter(relPathFix(dir)));
                if (!fileEntries.length) return callback(void 0, true);
                setImmediate(
                  fileEntries.reverse().reduce(function(next, entry) {
                    return function(err3, done) {
                      if (err3 || done === false) return setImmediate(next, err3, false);
                      self2.addLocalFileAsync(
                        {
                          localPath: entry,
                          zipPath: pth.dirname(relPathFix(entry)),
                          zipName: fileNameFix(entry)
                        },
                        next
                      );
                    };
                  }, callback)
                );
              });
            }
          });
        }, "addLocalFolderAsync2"),
        /**
         * Adds a local directory and all its nested files and directories to the archive
         *
         * @param {string} localPath - path where files will be extracted
         * @param {object} props - optional properties
         * @param {string} [props.zipPath] - optional path inside zip
         * @param {RegExp|function} [props.filter] - optional RegExp or Function if files match will be included.
         * @param {function|string} [props.namefix] - optional function to help fix filename
         */
        addLocalFolderPromise: /* @__PURE__ */ __name(function(localPath, props) {
          return new Promise((resolve, reject) => {
            this.addLocalFolderAsync2(Object.assign({ localPath }, props), (err, done) => {
              if (err) return reject(err);
              if (done) resolve(this);
            });
          });
        }, "addLocalFolderPromise"),
        /**
         * Allows you to create a entry (file or directory) in the zip file.
         * If you want to create a directory the entryName must end in / and a null buffer should be provided.
         * Comment and attributes are optional
         *
         * @param {string} entryName
         * @param {Buffer | string} content - file content as buffer or utf8 coded string
         * @param {string} [comment] - file comment
         * @param {number | object} [attr] - number as unix file permissions, object as filesystem Stats object
         */
        addFile: /* @__PURE__ */ __name(function(entryName, content, comment, attr) {
          entryName = zipnamefix(entryName);
          let entry = getEntry(entryName);
          const update = entry != null;
          if (!update) {
            entry = new ZipEntry(opts);
            entry.entryName = entryName;
          }
          entry.comment = comment || "";
          const isStat = "object" === typeof attr && attr instanceof filetools.fs.Stats;
          if (isStat) {
            entry.header.time = attr.mtime;
          }
          var fileattr = entry.isDirectory ? 16 : 0;
          let unix = entry.isDirectory ? 16384 : 32768;
          if (isStat) {
            unix |= 4095 & attr.mode;
          } else if ("number" === typeof attr) {
            unix |= 4095 & attr;
          } else {
            unix |= entry.isDirectory ? 493 : 420;
          }
          fileattr = (fileattr | unix << 16) >>> 0;
          entry.attr = fileattr;
          entry.setData(content);
          if (!update) _zip.setEntry(entry);
          return entry;
        }, "addFile"),
        /**
         * Returns an array of ZipEntry objects representing the files and folders inside the archive
         *
         * @param {string} [password]
         * @returns Array
         */
        getEntries: /* @__PURE__ */ __name(function(password) {
          _zip.password = password;
          return _zip ? _zip.entries : [];
        }, "getEntries"),
        /**
         * Returns a ZipEntry object representing the file or folder specified by ``name``.
         *
         * @param {string} name
         * @return ZipEntry
         */
        getEntry: /* @__PURE__ */ __name(function(name) {
          return getEntry(name);
        }, "getEntry"),
        getEntryCount: /* @__PURE__ */ __name(function() {
          return _zip.getEntryCount();
        }, "getEntryCount"),
        forEach: /* @__PURE__ */ __name(function(callback) {
          return _zip.forEach(callback);
        }, "forEach"),
        /**
         * Extracts the given entry to the given targetPath
         * If the entry is a directory inside the archive, the entire directory and it's subdirectories will be extracted
         *
         * @param {string|ZipEntry} entry - ZipEntry object or String with the full path of the entry
         * @param {string} targetPath - Target folder where to write the file
         * @param {boolean} [maintainEntryPath=true] - If maintainEntryPath is true and the entry is inside a folder, the entry folder will be created in targetPath as well. Default is TRUE
         * @param {boolean} [overwrite=false] - If the file already exists at the target path, the file will be overwriten if this is true.
         * @param {boolean} [keepOriginalPermission=false] - The file will be set as the permission from the entry if this is true.
         * @param {string} [outFileName] - String If set will override the filename of the extracted file (Only works if the entry is a file)
         *
         * @return Boolean
         */
        extractEntryTo: /* @__PURE__ */ __name(function(entry, targetPath, maintainEntryPath, overwrite, keepOriginalPermission, outFileName) {
          overwrite = get_Bool(false, overwrite);
          keepOriginalPermission = get_Bool(false, keepOriginalPermission);
          maintainEntryPath = get_Bool(true, maintainEntryPath);
          outFileName = get_Str(keepOriginalPermission, outFileName);
          var item = getEntry(entry);
          if (!item) {
            throw Utils.Errors.NO_ENTRY();
          }
          var entryName = canonical(item.entryName);
          var target = sanitize(targetPath, outFileName && !item.isDirectory ? canonical(outFileName) : maintainEntryPath ? entryName : pth.basename(entryName));
          if (item.isDirectory) {
            var children = _zip.getEntryChildren(item);
            children.forEach(function(child) {
              if (child.isDirectory) return;
              var content2 = child.getData();
              if (!content2) {
                throw Utils.Errors.CANT_EXTRACT_FILE();
              }
              var name = canonical(maintainEntryPath ? child.entryName : child.entryName.substring(item.entryName.length));
              var childName = sanitize(targetPath, name);
              filetools.assertPathSafe(targetPath, childName);
              const fileAttr2 = keepOriginalPermission ? child.header.fileAttr : void 0;
              filetools.writeFileTo(childName, content2, overwrite, fileAttr2);
            });
            return true;
          }
          var content = item.getData(_zip.password);
          if (!content) throw Utils.Errors.CANT_EXTRACT_FILE();
          filetools.assertPathSafe(targetPath, target);
          if (filetools.fs.existsSync(target) && !overwrite) {
            throw Utils.Errors.CANT_OVERRIDE();
          }
          const fileAttr = keepOriginalPermission ? entry.header.fileAttr : void 0;
          filetools.writeFileTo(target, content, overwrite, fileAttr);
          return true;
        }, "extractEntryTo"),
        /**
         * Test the archive
         * @param {string} [pass]
         */
        test: /* @__PURE__ */ __name(function(pass) {
          if (!_zip) {
            return false;
          }
          for (var entry of _zip.entries) {
            try {
              if (entry.isDirectory) {
                continue;
              }
              var content = entry.getData(pass);
              if (!content) {
                return false;
              }
            } catch (err) {
              return false;
            }
          }
          return true;
        }, "test"),
        /**
         * Extracts the entire archive to the given location
         *
         * @param {string} targetPath Target location
         * @param {boolean} [overwrite=false] If the file already exists at the target path, the file will be overwriten if this is true.
         *                  Default is FALSE
         * @param {boolean} [keepOriginalPermission=false] The file will be set as the permission from the entry if this is true.
         *                  Default is FALSE
         * @param {string|Buffer} [pass] password
         */
        extractAllTo: /* @__PURE__ */ __name(function(targetPath, overwrite, keepOriginalPermission, pass) {
          keepOriginalPermission = get_Bool(false, keepOriginalPermission);
          pass = get_Str(keepOriginalPermission, pass);
          overwrite = get_Bool(false, overwrite);
          if (!_zip) throw Utils.Errors.NO_ZIP();
          const dirEntries = [];
          _zip.entries.forEach(function(entry) {
            var entryName = sanitize(targetPath, canonical(entry.entryName));
            filetools.assertPathSafe(targetPath, entryName);
            if (entry.isDirectory) {
              filetools.makeDir(entryName);
              if (keepOriginalPermission) dirEntries.push({ path: entryName, attr: entry.header.fileAttr });
              return;
            }
            var content = entry.getData(pass);
            if (!content) {
              throw Utils.Errors.CANT_EXTRACT_FILE();
            }
            const fileAttr = keepOriginalPermission ? entry.header.fileAttr : void 0;
            filetools.writeFileTo(entryName, content, overwrite, fileAttr);
            try {
              filetools.fs.utimesSync(entryName, entry.header.time, entry.header.time);
            } catch (err) {
            }
          });
          applyDirAttributes(dirEntries);
        }, "extractAllTo"),
        /**
         * Asynchronous extractAllTo
         *
         * @param {string} targetPath Target location
         * @param {boolean} [overwrite=false] If the file already exists at the target path, the file will be overwriten if this is true.
         *                  Default is FALSE
         * @param {boolean} [keepOriginalPermission=false] The file will be set as the permission from the entry if this is true.
         *                  Default is FALSE
         * @param {function} callback The callback will be executed when all entries are extracted successfully or any error is thrown.
         */
        extractAllToAsync: /* @__PURE__ */ __name(function(targetPath, overwrite, keepOriginalPermission, callback) {
          callback = get_Fun(overwrite, keepOriginalPermission, callback);
          keepOriginalPermission = get_Bool(false, keepOriginalPermission);
          overwrite = get_Bool(false, overwrite);
          if (!callback) {
            return new Promise((resolve, reject) => {
              this.extractAllToAsync(targetPath, overwrite, keepOriginalPermission, function(err) {
                if (err) {
                  reject(err);
                } else {
                  resolve(this);
                }
              });
            });
          }
          if (!_zip) {
            callback(Utils.Errors.NO_ZIP());
            return;
          }
          targetPath = pth.resolve(targetPath);
          const getPath = /* @__PURE__ */ __name((entry) => sanitize(targetPath, pth.normalize(canonical(entry.entryName))), "getPath");
          const getError = /* @__PURE__ */ __name((msg, file) => new Error(msg + ': "' + file + '"'), "getError");
          const dirEntries = [];
          const fileEntries = [];
          _zip.entries.forEach((e) => {
            if (e.isDirectory) {
              dirEntries.push(e);
            } else {
              fileEntries.push(e);
            }
          });
          const deferredDirAttr = [];
          for (const entry of dirEntries) {
            const dirPath = getPath(entry);
            const dirAttr = keepOriginalPermission ? entry.header.fileAttr : void 0;
            try {
              filetools.assertPathSafe(targetPath, dirPath);
              filetools.makeDir(dirPath);
            } catch (er) {
              callback(getError("Unable to create folder", dirPath));
              continue;
            }
            if (dirAttr) deferredDirAttr.push({ path: dirPath, attr: dirAttr });
            try {
              filetools.fs.utimesSync(dirPath, entry.header.time, entry.header.time);
            } catch (er) {
            }
          }
          const done = /* @__PURE__ */ __name((err) => {
            if (!err) {
              try {
                applyDirAttributes(deferredDirAttr);
              } catch (er) {
                return callback(getError("Unable to set folder permissions", er.path || ""));
              }
            }
            callback(err);
          }, "done");
          fileEntries.reverse().reduce(function(next, entry) {
            return function(err) {
              if (err) {
                next(err);
              } else {
                const entryName = pth.normalize(canonical(entry.entryName));
                const filePath = sanitize(targetPath, entryName);
                try {
                  filetools.assertPathSafe(targetPath, filePath);
                } catch (er) {
                  return next(er);
                }
                entry.getDataAsync(function(content, err_1) {
                  if (err_1) {
                    next(err_1);
                  } else if (!content) {
                    next(Utils.Errors.CANT_EXTRACT_FILE());
                  } else {
                    const fileAttr = keepOriginalPermission ? entry.header.fileAttr : void 0;
                    filetools.writeFileToAsync(filePath, content, overwrite, fileAttr, function(succ) {
                      if (!succ) {
                        return next(getError("Unable to write file", filePath));
                      }
                      filetools.fs.utimes(filePath, entry.header.time, entry.header.time, function() {
                        next();
                      });
                    });
                  }
                });
              }
            };
          }, done)();
        }, "extractAllToAsync"),
        /**
         * Writes the newly created zip file to disk at the specified location or if a zip was opened and no ``targetFileName`` is provided, it will overwrite the opened zip
         *
         * @param {string} targetFileName
         * @param {function} callback
         */
        writeZip: /* @__PURE__ */ __name(function(targetFileName, callback) {
          if (arguments.length === 1) {
            if (typeof targetFileName === "function") {
              callback = targetFileName;
              targetFileName = "";
            }
          }
          if (!targetFileName && opts.filename) {
            targetFileName = opts.filename;
          }
          if (!targetFileName) return;
          var zipData = _zip.compressToBuffer();
          if (zipData) {
            var ok = filetools.writeFileTo(targetFileName, zipData, true);
            if (typeof callback === "function") callback(!ok ? new Error("failed") : null, "");
          }
        }, "writeZip"),
        /**
                 *
                 * @param {string} targetFileName
                 * @param {object} [props]
                 * @param {boolean} [props.overwrite=true] If the file already exists at the target path, the file will be overwriten if this is true.
                 * @param {boolean} [props.perm] The file will be set as the permission from the entry if this is true.
        
                 * @returns {Promise<void>}
                 */
        writeZipPromise: /* @__PURE__ */ __name(function(targetFileName, props) {
          const { overwrite, perm } = Object.assign({ overwrite: true }, props);
          return new Promise((resolve, reject) => {
            if (!targetFileName && opts.filename) targetFileName = opts.filename;
            if (!targetFileName) reject("ADM-ZIP: ZIP File Name Missing");
            this.toBufferPromise().then((zipData) => {
              const ret = /* @__PURE__ */ __name((done) => done ? resolve(done) : reject("ADM-ZIP: Wasn't able to write zip file"), "ret");
              filetools.writeFileToAsync(targetFileName, zipData, overwrite, perm, ret);
            }, reject);
          });
        }, "writeZipPromise"),
        /**
         * @returns {Promise<Buffer>} A promise to the Buffer.
         */
        toBufferPromise: /* @__PURE__ */ __name(function() {
          return new Promise((resolve, reject) => {
            _zip.toAsyncBuffer(resolve, reject);
          });
        }, "toBufferPromise"),
        /**
         * Returns the content of the entire zip file as a Buffer object
         *
         * @prop {function} [onSuccess]
         * @prop {function} [onFail]
         * @prop {function} [onItemStart]
         * @prop {function} [onItemEnd]
         * @returns {Buffer}
         */
        toBuffer: /* @__PURE__ */ __name(function(onSuccess, onFail, onItemStart, onItemEnd) {
          if (typeof onSuccess === "function") {
            _zip.toAsyncBuffer(onSuccess, onFail, onItemStart, onItemEnd);
            return null;
          }
          return _zip.compressToBuffer();
        }, "toBuffer")
      };
    };
  }
});

// node_modules/generative-bayesian-network/bayesian-node.js
var require_bayesian_node = __commonJS({
  "node_modules/generative-bayesian-network/bayesian-node.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.BayesianNode = void 0;
    function getRelativeFrequencies(data, attributeName) {
      const frequencies = {};
      const totalCount = data.length;
      data.forEach((record) => {
        const value = record[attributeName];
        frequencies[value] = (frequencies[value] ?? 0) + 1;
      });
      return Object.fromEntries(Object.entries(frequencies).map(([key, value]) => [
        key,
        value / totalCount
      ]));
    }
    __name(getRelativeFrequencies, "getRelativeFrequencies");
    var BayesianNode = class {
      static {
        __name(this, "BayesianNode");
      }
      /**
       * @param nodeDefinition Node structure and distributions definition taken from the network definition file.
       */
      constructor(nodeDefinition) {
        Object.defineProperty(this, "nodeDefinition", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: void 0
        });
        this.nodeDefinition = nodeDefinition;
      }
      toJSON() {
        return this.nodeDefinition;
      }
      /**
       * Extracts unconditional probabilities of node values given the values of the parent nodes
       * @param parentValues Parent nodes values.
       */
      getProbabilitiesGivenKnownValues(parentValues = {}) {
        let probabilities = this.nodeDefinition.conditionalProbabilities;
        for (const parentName of this.parentNames) {
          const parentValue = parentValues[parentName];
          if (parentValue in probabilities.deeper) {
            probabilities = probabilities.deeper[parentValue];
          } else {
            probabilities = probabilities.skip;
          }
        }
        return probabilities;
      }
      /**
       * Randomly samples from the given values using the given probabilities
       * @param possibleValues A list of values to sample from.
       * @param totalProbabilityOfPossibleValues Sum of probabilities of possibleValues in the conditional distribution.
       * @param probabilities A dictionary of probabilities from the conditional distribution, indexed by the values.
       */
      sampleRandomValueFromPossibilities(possibleValues, totalProbabilityOfPossibleValues, probabilities) {
        let chosenValue = possibleValues[0];
        const anchor = Math.random() * totalProbabilityOfPossibleValues;
        let cumulativeProbability = 0;
        for (const possibleValue of possibleValues) {
          cumulativeProbability += probabilities[possibleValue];
          if (cumulativeProbability > anchor) {
            chosenValue = possibleValue;
            break;
          }
        }
        return chosenValue;
      }
      /**
       * Randomly samples from the conditional distribution of this node given values of parents
       * @param parentValues Values of the parent nodes.
       */
      sample(parentValues = {}) {
        const probabilities = this.getProbabilitiesGivenKnownValues(parentValues);
        const possibleValues = Object.keys(probabilities);
        return this.sampleRandomValueFromPossibilities(possibleValues, 1, probabilities);
      }
      /**
       * Randomly samples from the conditional distribution of this node given restrictions on the possible
       * values and the values of the parents.
       * @param parentValues Values of the parent nodes.
       * @param valuePossibilities List of possible values for this node.
       * @param bannedValues What values of this node are banned.
       */
      sampleAccordingToRestrictions(parentValues, valuePossibilities, bannedValues) {
        const probabilities = this.getProbabilitiesGivenKnownValues(parentValues);
        let totalProbability = 0;
        const validValues = [];
        const valuesInDistribution = Object.keys(probabilities);
        const possibleValues = valuePossibilities || valuesInDistribution;
        for (const value of possibleValues) {
          if (!bannedValues.includes(value) && valuesInDistribution.includes(value)) {
            validValues.push(value);
            totalProbability += probabilities[value];
          }
        }
        if (validValues.length === 0)
          return false;
        return this.sampleRandomValueFromPossibilities(validValues, totalProbability, probabilities);
      }
      /**
       * Sets the conditional probability distribution for this node to match the given data.
       * @param data A RecordList containing the data.
       * @param possibleParentValues A dictionary of lists of possible values for parent nodes.
       */
      setProbabilitiesAccordingToData(data, possibleParentValues = {}) {
        this.nodeDefinition.possibleValues = Array.from(new Set(data.map((record) => record[this.name])));
        this.nodeDefinition.conditionalProbabilities = this.recursivelyCalculateConditionalProbabilitiesAccordingToData(data, possibleParentValues, 0);
      }
      /**
       * Recursively calculates the conditional probability distribution for this node from the data.
       * @param dataframe A Danfo.js dataframe containing the data.
       * @param possibleParentValues A dictionary of lists of possible values for parent nodes.
       * @param depth Depth of the current recursive call.
       */
      recursivelyCalculateConditionalProbabilitiesAccordingToData(data, possibleParentValues, depth) {
        let probabilities = {
          deeper: {}
        };
        if (depth < this.parentNames.length) {
          const currentParentName = this.parentNames[depth];
          for (const possibleValue of possibleParentValues[currentParentName]) {
            const skip = !data.map((record) => record[currentParentName]).includes(possibleValue);
            let filteredData = data;
            if (!skip) {
              filteredData = data.filter((record) => record[currentParentName] === possibleValue);
            }
            const nextLevel = this.recursivelyCalculateConditionalProbabilitiesAccordingToData(filteredData, possibleParentValues, depth + 1);
            if (!skip) {
              probabilities.deeper[possibleValue] = nextLevel;
            } else {
              probabilities.skip = nextLevel;
            }
          }
        } else {
          probabilities = getRelativeFrequencies(data, this.name);
        }
        return probabilities;
      }
      get name() {
        return this.nodeDefinition.name;
      }
      get parentNames() {
        return this.nodeDefinition.parentNames;
      }
      get possibleValues() {
        return this.nodeDefinition.possibleValues;
      }
    };
    exports2.BayesianNode = BayesianNode;
  }
});

// node_modules/generative-bayesian-network/bayesian-network.js
var require_bayesian_network = __commonJS({
  "node_modules/generative-bayesian-network/bayesian-network.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.BayesianNetwork = void 0;
    var AdmZip = require_adm_zip();
    var bayesian_node_1 = require_bayesian_node();
    var BayesianNetwork = class {
      static {
        __name(this, "BayesianNetwork");
      }
      constructor({ path: path2 }) {
        Object.defineProperty(this, "nodesInSamplingOrder", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: []
        });
        Object.defineProperty(this, "nodesByName", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: {}
        });
        const zip = new AdmZip(path2);
        const zipEntries = zip.getEntries();
        const networkDefinition = JSON.parse(zipEntries[0].getData().toString("utf8"));
        this.nodesInSamplingOrder = networkDefinition.nodes.map((nodeDefinition) => new bayesian_node_1.BayesianNode(nodeDefinition));
        this.nodesByName = this.nodesInSamplingOrder.reduce((p, node) => ({
          ...p,
          [node.name]: node
        }), {});
      }
      /**
       * Randomly samples from the distribution represented by the bayesian network.
       * @param inputValues Already known node values.
       */
      generateSample(inputValues = {}) {
        const sample = inputValues;
        for (const node of this.nodesInSamplingOrder) {
          if (!(node.name in sample)) {
            sample[node.name] = node.sample(sample);
          }
        }
        return sample;
      }
      /**
       * Randomly samples values from the distribution represented by the bayesian network,
       * making sure the sample is consistent with the provided restrictions on value possibilities.
       * Returns false if no such sample can be generated.
       * @param valuePossibilities A dictionary of lists of possible values for nodes (if a node isn't present in the dictionary, all values are possible).
       */
      generateConsistentSampleWhenPossible(valuePossibilities) {
        return this.recursivelyGenerateConsistentSampleWhenPossible({}, valuePossibilities, 0);
      }
      /**
       * Recursively generates a random sample consistent with the given restrictions on possible values.
       * @param sampleSoFar Already known node values.
       * @param valuePossibilities A dictionary of lists of possible values for nodes (if a node isn't present in the dictionary, all values are possible).
       * @param depth Current recursion depth.
       */
      recursivelyGenerateConsistentSampleWhenPossible(sampleSoFar, valuePossibilities, depth) {
        const bannedValues = [];
        const node = this.nodesInSamplingOrder[depth];
        let sampleValue;
        do {
          sampleValue = node.sampleAccordingToRestrictions(sampleSoFar, valuePossibilities[node.name], bannedValues);
          if (!sampleValue)
            break;
          sampleSoFar[node.name] = sampleValue;
          if (depth + 1 < this.nodesInSamplingOrder.length) {
            const sample = this.recursivelyGenerateConsistentSampleWhenPossible(sampleSoFar, valuePossibilities, depth + 1);
            if (Object.keys(sample).length !== 0) {
              return sample;
            }
          } else {
            return sampleSoFar;
          }
          bannedValues.push(sampleValue);
        } while (sampleValue);
        return {};
      }
      /**
       * Sets the conditional probability distributions of this network's nodes to match the given data.
       * @param dataframe A Danfo.js dataframe containing the data.
       */
      setProbabilitiesAccordingToData(data) {
        this.nodesInSamplingOrder.forEach((node, i2) => {
          console.log(`${i2}/${this.nodesInSamplingOrder.length} Setting probabilities for node ${node.name}`);
          const possibleParentValues = {};
          for (const parentName of node.parentNames) {
            possibleParentValues[parentName] = this.nodesByName[parentName].possibleValues;
          }
          node.setProbabilitiesAccordingToData(data, possibleParentValues);
        });
      }
      /**
       * Saves the network definition to the specified file path to be used later.
       * @param networkDefinitionFilePath File path where the network definition should be saved.
       */
      saveNetworkDefinition({ path: path2 }) {
        const network = {
          nodes: this.nodesInSamplingOrder
        };
        const zip = new AdmZip();
        zip.addFile("network.json", Buffer.from(JSON.stringify(network), "utf8"));
        zip.writeZip(path2);
      }
    };
    exports2.BayesianNetwork = BayesianNetwork;
  }
});

// node_modules/generative-bayesian-network/utils.js
var require_utils2 = __commonJS({
  "node_modules/generative-bayesian-network/utils.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.arrayIntersection = arrayIntersection;
    exports2.arrayUnion = arrayUnion;
    exports2.arrayZip = arrayZip;
    exports2.getConstraintClosure = getConstraintClosure;
    function arrayIntersection(a2, b) {
      return a2.filter((x) => b.includes(x));
    }
    __name(arrayIntersection, "arrayIntersection");
    function arrayUnion(a2, b) {
      return [...a2, ...b.filter((x) => !a2.includes(x))];
    }
    __name(arrayUnion, "arrayUnion");
    function arrayZip(a2, b, f) {
      return a2.map((x, i2) => f(x, b[i2]));
    }
    __name(arrayZip, "arrayZip");
    function getConstraintClosure(network, possibleValues) {
      function undeeper(obj) {
        if (typeof obj !== "object" || obj === null)
          return obj;
        const result = {};
        for (const key of Object.keys(obj)) {
          if (key === "skip")
            continue;
          if (key === "deeper") {
            Object.assign(result, undeeper(obj[key]));
            continue;
          }
          result[key] = undeeper(obj[key]);
        }
        return result;
      }
      __name(undeeper, "undeeper");
      function filterByLastLevelKeys(tree, validKeys) {
        let foundPaths = [];
        const dfs = /* @__PURE__ */ __name((t, acc) => {
          for (const key of Object.keys(t)) {
            if (typeof t[key] !== "object" || !t[key]) {
              if (validKeys.includes(key)) {
                foundPaths = foundPaths.length === 0 ? acc.map((x) => [x]) : arrayZip(foundPaths, acc.map((x) => [x]), (a2, b) => [.../* @__PURE__ */ new Set([...a2, ...b])]);
              }
              continue;
            } else {
              dfs(t[key], [...acc, key]);
            }
          }
        }, "dfs");
        dfs(tree, []);
        return foundPaths;
      }
      __name(filterByLastLevelKeys, "filterByLastLevelKeys");
      const sets = [];
      let foundMatchingValues = false;
      for (const key of Object.keys(possibleValues)) {
        if (!Array.isArray(possibleValues[key]))
          continue;
        if (possibleValues[key].length === 0) {
          throw new Error(`The current constraints are too restrictive. 
No possible values can be found for the given constraints.`);
        }
        const node = network["nodesByName"][key]["nodeDefinition"];
        const tree = undeeper(node.conditionalProbabilities);
        const zippedValues = filterByLastLevelKeys(tree, possibleValues[key]);
        if (zippedValues.length > 0) {
          foundMatchingValues = true;
        }
        sets.push({
          ...Object.fromEntries(zippedValues.map((x, i2) => [node.parentNames[i2], x])),
          [key]: possibleValues[key]
        });
      }
      if (!foundMatchingValues) {
        return {};
      }
      return sets.reduce((acc, x) => {
        for (const key of Object.keys(x)) {
          acc[key] = acc[key] ? arrayIntersection(acc[key], x[key]) : x[key];
          if (acc[key].length === 0) {
            throw new Error(`The current constraints are too restrictive. 
No possible values can be found for the given constraints.`);
          }
        }
        return acc;
      }, {});
    }
    __name(getConstraintClosure, "getConstraintClosure");
  }
});

// node_modules/generative-bayesian-network/index.js
var require_generative_bayesian_network = __commonJS({
  "node_modules/generative-bayesian-network/index.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.utils = exports2.BayesianNetwork = void 0;
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    var bayesian_network_1 = require_bayesian_network();
    Object.defineProperty(exports2, "BayesianNetwork", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return bayesian_network_1.BayesianNetwork;
    }, "get") });
    exports2.utils = tslib_1.__importStar(require_utils2());
  }
});

// node_modules/header-generator/constants.js
var require_constants2 = __commonJS({
  "node_modules/header-generator/constants.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.HTTP2_SEC_FETCH_ATTRIBUTES = exports2.HTTP1_SEC_FETCH_ATTRIBUTES = exports2.MISSING_VALUE_DATASET_TOKEN = exports2.DEVICE_NODE_NAME = exports2.OPERATING_SYSTEM_NODE_NAME = exports2.BROWSER_HTTP_NODE_NAME = exports2.SUPPORTED_HTTP_VERSIONS = exports2.SUPPORTED_DEVICES = exports2.SUPPORTED_OPERATING_SYSTEMS = exports2.SUPPORTED_BROWSERS = void 0;
    exports2.SUPPORTED_BROWSERS = [
      "chrome",
      "firefox",
      "safari",
      "edge"
    ];
    exports2.SUPPORTED_OPERATING_SYSTEMS = [
      "windows",
      "macos",
      "linux",
      "android",
      "ios"
    ];
    exports2.SUPPORTED_DEVICES = ["desktop", "mobile"];
    exports2.SUPPORTED_HTTP_VERSIONS = ["1", "2"];
    exports2.BROWSER_HTTP_NODE_NAME = "*BROWSER_HTTP";
    exports2.OPERATING_SYSTEM_NODE_NAME = "*OPERATING_SYSTEM";
    exports2.DEVICE_NODE_NAME = "*DEVICE";
    exports2.MISSING_VALUE_DATASET_TOKEN = "*MISSING_VALUE*";
    exports2.HTTP1_SEC_FETCH_ATTRIBUTES = {
      mode: "Sec-Fetch-Mode",
      dest: "Sec-Fetch-Dest",
      site: "Sec-Fetch-Site",
      user: "Sec-Fetch-User"
    };
    exports2.HTTP2_SEC_FETCH_ATTRIBUTES = {
      mode: "sec-fetch-mode",
      dest: "sec-fetch-dest",
      site: "sec-fetch-site",
      user: "sec-fetch-user"
    };
  }
});

// stub:browserslist
var require_browserslist = __commonJS({
  "stub:browserslist"(exports2, module2) {
    module2.exports = () => {
      throw new Error("browserListQuery is not supported in the bundled got.js");
    };
  }
});

// node_modules/header-generator/utils.js
var require_utils3 = __commonJS({
  "node_modules/header-generator/utils.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.shuffleArray = exports2.getBrowsersFromQuery = exports2.getBrowser = exports2.getUserAgent = void 0;
    var constants_1 = require_constants2();
    var getUserAgent2 = /* @__PURE__ */ __name((headers) => {
      for (const [header, value] of Object.entries(headers)) {
        if (header.toLowerCase() === "user-agent") {
          return value;
        }
      }
      return void 0;
    }, "getUserAgent");
    exports2.getUserAgent = getUserAgent2;
    var getBrowser2 = /* @__PURE__ */ __name((userAgent) => {
      if (!userAgent) {
        return void 0;
      }
      let browser;
      if (userAgent.includes("Firefox")) {
        browser = "firefox";
      } else if (userAgent.includes("Chrome")) {
        browser = "chrome";
      } else {
        browser = "safari";
      }
      return browser;
    }, "getBrowser");
    exports2.getBrowser = getBrowser2;
    var getBrowsersWithVersions = /* @__PURE__ */ __name((browserList) => {
      const browsersWithVersions = {};
      for (const browserDefinition of browserList) {
        const [browserSplit, versionString] = browserDefinition.split(" ");
        const browser = browserSplit;
        const version = parseInt(versionString, 10);
        if (!constants_1.SUPPORTED_BROWSERS.includes(browser)) {
          continue;
        }
        if (browsersWithVersions[browser]) {
          browsersWithVersions[browser].push(version);
        } else {
          browsersWithVersions[browser] = [version];
        }
      }
      return browsersWithVersions;
    }, "getBrowsersWithVersions");
    var getOptimizedVersionDistribution = /* @__PURE__ */ __name((browsersWithVersions) => {
      const finalOptimizedBrowsers = [];
      Object.entries(browsersWithVersions).forEach(([browser, versions]) => {
        const sortedVersions = versions.sort((a2, b) => a2 - b);
        let lowestVersionSoFar = sortedVersions[0];
        sortedVersions.forEach((version, index) => {
          const nextVersion = sortedVersions[index + 1];
          const isLast = index === sortedVersions.length - 1;
          const isNextVersionGap = nextVersion - version > 1;
          if (isNextVersionGap || isLast) {
            finalOptimizedBrowsers.push({
              name: browser,
              minVersion: lowestVersionSoFar,
              maxVersion: version
            });
            lowestVersionSoFar = nextVersion;
          }
        });
      });
      return finalOptimizedBrowsers;
    }, "getOptimizedVersionDistribution");
    var getBrowsersFromQuery = /* @__PURE__ */ __name((browserListQuery) => {
      const browserList = require_browserslist()(browserListQuery);
      const browsersWithVersions = getBrowsersWithVersions(browserList);
      return getOptimizedVersionDistribution(browsersWithVersions);
    }, "getBrowsersFromQuery");
    exports2.getBrowsersFromQuery = getBrowsersFromQuery;
    var shuffleArray = /* @__PURE__ */ __name((array) => {
      for (let i2 = array.length - 1; i2 > 0; i2--) {
        const j = Math.floor(Math.random() * (i2 + 1));
        [array[i2], array[j]] = [array[j], array[i2]];
      }
      return array;
    }, "shuffleArray");
    exports2.shuffleArray = shuffleArray;
  }
});

// node_modules/header-generator/node_modules/callsites/index.js
var require_callsites = __commonJS({
  "node_modules/header-generator/node_modules/callsites/index.js"(exports2, module2) {
    "use strict";
    var callsites2 = /* @__PURE__ */ __name(() => {
      const _prepareStackTrace = Error.prepareStackTrace;
      Error.prepareStackTrace = (_, stack2) => stack2;
      const stack = new Error().stack.slice(1);
      Error.prepareStackTrace = _prepareStackTrace;
      return stack;
    }, "callsites");
    module2.exports = callsites2;
    module2.exports.default = callsites2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/utils/is-valid-identifier.js
var require_is_valid_identifier = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/utils/is-valid-identifier.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    var identifierRegex2 = /^[a-z$_][$\w]*$/i;
    var reservedSet = /* @__PURE__ */ new Set([
      "undefined",
      "null",
      "true",
      "false",
      "super",
      "this",
      "Infinity",
      "NaN"
    ]);
    exports2.default = (string) => string && !reservedSet.has(string) && identifierRegex2.test(string);
  }
});

// node_modules/header-generator/node_modules/ow/dist/utils/node/is-node.js
var require_is_node = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/utils/node/is-node.js"(exports2) {
    "use strict";
    var _a;
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.default = Boolean((_a = process === null || process === void 0 ? void 0 : process.versions) === null || _a === void 0 ? void 0 : _a.node);
  }
});

// node_modules/header-generator/node_modules/ow/dist/utils/infer-label.js
var require_infer_label = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/utils/infer-label.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.inferLabel = void 0;
    var fs3 = require("fs");
    var is_valid_identifier_1 = require_is_valid_identifier();
    var is_node_1 = require_is_node();
    var labelRegex2 = /^.*?\((?<label>.*?)[,)]/;
    var inferLabel2 = /* @__PURE__ */ __name((callsites2) => {
      var _a;
      if (!is_node_1.default) {
        return;
      }
      const functionCallStackFrame = callsites2[1];
      if (!functionCallStackFrame) {
        return;
      }
      const fileName = functionCallStackFrame.getFileName();
      const lineNumber = functionCallStackFrame.getLineNumber();
      const columnNumber = functionCallStackFrame.getColumnNumber();
      if (fileName === null || lineNumber === null || columnNumber === null) {
        return;
      }
      let content = [];
      try {
        content = fs3.readFileSync(fileName, "utf8").split("\n");
      } catch {
        return;
      }
      let line = content[lineNumber - 1];
      if (!line) {
        return;
      }
      line = line.slice(columnNumber - 1);
      const match = labelRegex2.exec(line);
      if (!((_a = match === null || match === void 0 ? void 0 : match.groups) === null || _a === void 0 ? void 0 : _a.label)) {
        return;
      }
      const token = match.groups.label;
      if ((0, is_valid_identifier_1.default)(token) || (0, is_valid_identifier_1.default)(token.split(".").pop())) {
        return token;
      }
      return;
    }, "inferLabel");
    exports2.inferLabel = inferLabel2;
  }
});

// node_modules/header-generator/node_modules/@sindresorhus/is/dist/index.js
var require_dist = __commonJS({
  "node_modules/header-generator/node_modules/@sindresorhus/is/dist/index.js"(exports2, module2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    var typedArrayTypeNames2 = [
      "Int8Array",
      "Uint8Array",
      "Uint8ClampedArray",
      "Int16Array",
      "Uint16Array",
      "Int32Array",
      "Uint32Array",
      "Float32Array",
      "Float64Array",
      "BigInt64Array",
      "BigUint64Array"
    ];
    function isTypedArrayName2(name) {
      return typedArrayTypeNames2.includes(name);
    }
    __name(isTypedArrayName2, "isTypedArrayName");
    var objectTypeNames2 = [
      "Function",
      "Generator",
      "AsyncGenerator",
      "GeneratorFunction",
      "AsyncGeneratorFunction",
      "AsyncFunction",
      "Observable",
      "Array",
      "Buffer",
      "Blob",
      "Object",
      "RegExp",
      "Date",
      "Error",
      "Map",
      "Set",
      "WeakMap",
      "WeakSet",
      "ArrayBuffer",
      "SharedArrayBuffer",
      "DataView",
      "Promise",
      "URL",
      "FormData",
      "URLSearchParams",
      "HTMLElement",
      ...typedArrayTypeNames2
    ];
    function isObjectTypeName2(name) {
      return objectTypeNames2.includes(name);
    }
    __name(isObjectTypeName2, "isObjectTypeName");
    var primitiveTypeNames2 = [
      "null",
      "undefined",
      "string",
      "number",
      "bigint",
      "boolean",
      "symbol"
    ];
    function isPrimitiveTypeName2(name) {
      return primitiveTypeNames2.includes(name);
    }
    __name(isPrimitiveTypeName2, "isPrimitiveTypeName");
    function isOfType(type) {
      return (value) => typeof value === type;
    }
    __name(isOfType, "isOfType");
    var { toString: toString3 } = Object.prototype;
    var getObjectType2 = /* @__PURE__ */ __name((value) => {
      const objectTypeName = toString3.call(value).slice(8, -1);
      if (/HTML\w+Element/.test(objectTypeName) && is2.domElement(value)) {
        return "HTMLElement";
      }
      if (isObjectTypeName2(objectTypeName)) {
        return objectTypeName;
      }
      return void 0;
    }, "getObjectType");
    var isObjectOfType = /* @__PURE__ */ __name((type) => (value) => getObjectType2(value) === type, "isObjectOfType");
    function is2(value) {
      if (value === null) {
        return "null";
      }
      switch (typeof value) {
        case "undefined":
          return "undefined";
        case "string":
          return "string";
        case "number":
          return "number";
        case "boolean":
          return "boolean";
        case "function":
          return "Function";
        case "bigint":
          return "bigint";
        case "symbol":
          return "symbol";
        default:
      }
      if (is2.observable(value)) {
        return "Observable";
      }
      if (is2.array(value)) {
        return "Array";
      }
      if (is2.buffer(value)) {
        return "Buffer";
      }
      const tagType = getObjectType2(value);
      if (tagType) {
        return tagType;
      }
      if (value instanceof String || value instanceof Boolean || value instanceof Number) {
        throw new TypeError("Please don't use object wrappers for primitive types");
      }
      return "Object";
    }
    __name(is2, "is");
    is2.undefined = isOfType("undefined");
    is2.string = isOfType("string");
    var isNumberType = isOfType("number");
    is2.number = (value) => isNumberType(value) && !is2.nan(value);
    is2.bigint = isOfType("bigint");
    is2.function_ = isOfType("function");
    is2.null_ = (value) => value === null;
    is2.class_ = (value) => is2.function_(value) && value.toString().startsWith("class ");
    is2.boolean = (value) => value === true || value === false;
    is2.symbol = isOfType("symbol");
    is2.numericString = (value) => is2.string(value) && !is2.emptyStringOrWhitespace(value) && !Number.isNaN(Number(value));
    is2.array = (value, assertion) => {
      if (!Array.isArray(value)) {
        return false;
      }
      if (!is2.function_(assertion)) {
        return true;
      }
      return value.every(assertion);
    };
    is2.buffer = (value) => {
      var _a, _b, _c, _d;
      return (_d = (_c = (_b = (_a = value) === null || _a === void 0 ? void 0 : _a.constructor) === null || _b === void 0 ? void 0 : _b.isBuffer) === null || _c === void 0 ? void 0 : _c.call(_b, value)) !== null && _d !== void 0 ? _d : false;
    };
    is2.blob = (value) => isObjectOfType("Blob")(value);
    is2.nullOrUndefined = (value) => is2.null_(value) || is2.undefined(value);
    is2.object = (value) => !is2.null_(value) && (typeof value === "object" || is2.function_(value));
    is2.iterable = (value) => {
      var _a;
      return is2.function_((_a = value) === null || _a === void 0 ? void 0 : _a[Symbol.iterator]);
    };
    is2.asyncIterable = (value) => {
      var _a;
      return is2.function_((_a = value) === null || _a === void 0 ? void 0 : _a[Symbol.asyncIterator]);
    };
    is2.generator = (value) => {
      var _a, _b;
      return is2.iterable(value) && is2.function_((_a = value) === null || _a === void 0 ? void 0 : _a.next) && is2.function_((_b = value) === null || _b === void 0 ? void 0 : _b.throw);
    };
    is2.asyncGenerator = (value) => is2.asyncIterable(value) && is2.function_(value.next) && is2.function_(value.throw);
    is2.nativePromise = (value) => isObjectOfType("Promise")(value);
    var hasPromiseAPI = /* @__PURE__ */ __name((value) => {
      var _a, _b;
      return is2.function_((_a = value) === null || _a === void 0 ? void 0 : _a.then) && is2.function_((_b = value) === null || _b === void 0 ? void 0 : _b.catch);
    }, "hasPromiseAPI");
    is2.promise = (value) => is2.nativePromise(value) || hasPromiseAPI(value);
    is2.generatorFunction = isObjectOfType("GeneratorFunction");
    is2.asyncGeneratorFunction = (value) => getObjectType2(value) === "AsyncGeneratorFunction";
    is2.asyncFunction = (value) => getObjectType2(value) === "AsyncFunction";
    is2.boundFunction = (value) => is2.function_(value) && !value.hasOwnProperty("prototype");
    is2.regExp = isObjectOfType("RegExp");
    is2.date = isObjectOfType("Date");
    is2.error = isObjectOfType("Error");
    is2.map = (value) => isObjectOfType("Map")(value);
    is2.set = (value) => isObjectOfType("Set")(value);
    is2.weakMap = (value) => isObjectOfType("WeakMap")(value);
    is2.weakSet = (value) => isObjectOfType("WeakSet")(value);
    is2.int8Array = isObjectOfType("Int8Array");
    is2.uint8Array = isObjectOfType("Uint8Array");
    is2.uint8ClampedArray = isObjectOfType("Uint8ClampedArray");
    is2.int16Array = isObjectOfType("Int16Array");
    is2.uint16Array = isObjectOfType("Uint16Array");
    is2.int32Array = isObjectOfType("Int32Array");
    is2.uint32Array = isObjectOfType("Uint32Array");
    is2.float32Array = isObjectOfType("Float32Array");
    is2.float64Array = isObjectOfType("Float64Array");
    is2.bigInt64Array = isObjectOfType("BigInt64Array");
    is2.bigUint64Array = isObjectOfType("BigUint64Array");
    is2.arrayBuffer = isObjectOfType("ArrayBuffer");
    is2.sharedArrayBuffer = isObjectOfType("SharedArrayBuffer");
    is2.dataView = isObjectOfType("DataView");
    is2.enumCase = (value, targetEnum) => Object.values(targetEnum).includes(value);
    is2.directInstanceOf = (instance, class_) => Object.getPrototypeOf(instance) === class_.prototype;
    is2.urlInstance = (value) => isObjectOfType("URL")(value);
    is2.urlString = (value) => {
      if (!is2.string(value)) {
        return false;
      }
      try {
        new URL(value);
        return true;
      } catch (_a) {
        return false;
      }
    };
    is2.truthy = (value) => Boolean(value);
    is2.falsy = (value) => !value;
    is2.nan = (value) => Number.isNaN(value);
    is2.primitive = (value) => is2.null_(value) || isPrimitiveTypeName2(typeof value);
    is2.integer = (value) => Number.isInteger(value);
    is2.safeInteger = (value) => Number.isSafeInteger(value);
    is2.plainObject = (value) => {
      if (toString3.call(value) !== "[object Object]") {
        return false;
      }
      const prototype = Object.getPrototypeOf(value);
      return prototype === null || prototype === Object.getPrototypeOf({});
    };
    is2.typedArray = (value) => isTypedArrayName2(getObjectType2(value));
    var isValidLength2 = /* @__PURE__ */ __name((value) => is2.safeInteger(value) && value >= 0, "isValidLength");
    is2.arrayLike = (value) => !is2.nullOrUndefined(value) && !is2.function_(value) && isValidLength2(value.length);
    is2.inRange = (value, range) => {
      if (is2.number(range)) {
        return value >= Math.min(0, range) && value <= Math.max(range, 0);
      }
      if (is2.array(range) && range.length === 2) {
        return value >= Math.min(...range) && value <= Math.max(...range);
      }
      throw new TypeError(`Invalid range: ${JSON.stringify(range)}`);
    };
    var NODE_TYPE_ELEMENT2 = 1;
    var DOM_PROPERTIES_TO_CHECK2 = [
      "innerHTML",
      "ownerDocument",
      "style",
      "attributes",
      "nodeValue"
    ];
    is2.domElement = (value) => {
      return is2.object(value) && value.nodeType === NODE_TYPE_ELEMENT2 && is2.string(value.nodeName) && !is2.plainObject(value) && DOM_PROPERTIES_TO_CHECK2.every((property) => property in value);
    };
    is2.observable = (value) => {
      var _a, _b, _c, _d;
      if (!value) {
        return false;
      }
      if (value === ((_b = (_a = value)[Symbol.observable]) === null || _b === void 0 ? void 0 : _b.call(_a))) {
        return true;
      }
      if (value === ((_d = (_c = value)["@@observable"]) === null || _d === void 0 ? void 0 : _d.call(_c))) {
        return true;
      }
      return false;
    };
    is2.nodeStream = (value) => is2.object(value) && is2.function_(value.pipe) && !is2.observable(value);
    is2.infinite = (value) => value === Infinity || value === -Infinity;
    var isAbsoluteMod2 = /* @__PURE__ */ __name((remainder) => (value) => is2.integer(value) && Math.abs(value % 2) === remainder, "isAbsoluteMod2");
    is2.evenInteger = isAbsoluteMod2(0);
    is2.oddInteger = isAbsoluteMod2(1);
    is2.emptyArray = (value) => is2.array(value) && value.length === 0;
    is2.nonEmptyArray = (value) => is2.array(value) && value.length > 0;
    is2.emptyString = (value) => is2.string(value) && value.length === 0;
    var isWhiteSpaceString = /* @__PURE__ */ __name((value) => is2.string(value) && !/\S/.test(value), "isWhiteSpaceString");
    is2.emptyStringOrWhitespace = (value) => is2.emptyString(value) || isWhiteSpaceString(value);
    is2.nonEmptyString = (value) => is2.string(value) && value.length > 0;
    is2.nonEmptyStringAndNotWhitespace = (value) => is2.string(value) && !is2.emptyStringOrWhitespace(value);
    is2.emptyObject = (value) => is2.object(value) && !is2.map(value) && !is2.set(value) && Object.keys(value).length === 0;
    is2.nonEmptyObject = (value) => is2.object(value) && !is2.map(value) && !is2.set(value) && Object.keys(value).length > 0;
    is2.emptySet = (value) => is2.set(value) && value.size === 0;
    is2.nonEmptySet = (value) => is2.set(value) && value.size > 0;
    is2.emptyMap = (value) => is2.map(value) && value.size === 0;
    is2.nonEmptyMap = (value) => is2.map(value) && value.size > 0;
    is2.propertyKey = (value) => is2.any([is2.string, is2.number, is2.symbol], value);
    is2.formData = (value) => isObjectOfType("FormData")(value);
    is2.urlSearchParams = (value) => isObjectOfType("URLSearchParams")(value);
    var predicateOnArray2 = /* @__PURE__ */ __name((method, predicate, values) => {
      if (!is2.function_(predicate)) {
        throw new TypeError(`Invalid predicate: ${JSON.stringify(predicate)}`);
      }
      if (values.length === 0) {
        throw new TypeError("Invalid number of values");
      }
      return method.call(values, predicate);
    }, "predicateOnArray");
    is2.any = (predicate, ...values) => {
      const predicates2 = is2.array(predicate) ? predicate : [predicate];
      return predicates2.some((singlePredicate) => predicateOnArray2(Array.prototype.some, singlePredicate, values));
    };
    is2.all = (predicate, ...values) => predicateOnArray2(Array.prototype.every, predicate, values);
    var assertType = /* @__PURE__ */ __name((condition, description, value, options = {}) => {
      if (!condition) {
        const { multipleValues } = options;
        const valuesMessage = multipleValues ? `received values of types ${[
          ...new Set(value.map((singleValue) => `\`${is2(singleValue)}\``))
        ].join(", ")}` : `received value of type \`${is2(value)}\``;
        throw new TypeError(`Expected value which is \`${description}\`, ${valuesMessage}.`);
      }
    }, "assertType");
    exports2.assert = {
      // Unknowns.
      undefined: /* @__PURE__ */ __name((value) => assertType(is2.undefined(value), "undefined", value), "undefined"),
      string: /* @__PURE__ */ __name((value) => assertType(is2.string(value), "string", value), "string"),
      number: /* @__PURE__ */ __name((value) => assertType(is2.number(value), "number", value), "number"),
      bigint: /* @__PURE__ */ __name((value) => assertType(is2.bigint(value), "bigint", value), "bigint"),
      // eslint-disable-next-line @typescript-eslint/ban-types
      function_: /* @__PURE__ */ __name((value) => assertType(is2.function_(value), "Function", value), "function_"),
      null_: /* @__PURE__ */ __name((value) => assertType(is2.null_(value), "null", value), "null_"),
      class_: /* @__PURE__ */ __name((value) => assertType(is2.class_(value), "Class", value), "class_"),
      boolean: /* @__PURE__ */ __name((value) => assertType(is2.boolean(value), "boolean", value), "boolean"),
      symbol: /* @__PURE__ */ __name((value) => assertType(is2.symbol(value), "symbol", value), "symbol"),
      numericString: /* @__PURE__ */ __name((value) => assertType(is2.numericString(value), "string with a number", value), "numericString"),
      array: /* @__PURE__ */ __name((value, assertion) => {
        const assert2 = assertType;
        assert2(is2.array(value), "Array", value);
        if (assertion) {
          value.forEach(assertion);
        }
      }, "array"),
      buffer: /* @__PURE__ */ __name((value) => assertType(is2.buffer(value), "Buffer", value), "buffer"),
      blob: /* @__PURE__ */ __name((value) => assertType(is2.blob(value), "Blob", value), "blob"),
      nullOrUndefined: /* @__PURE__ */ __name((value) => assertType(is2.nullOrUndefined(value), "null or undefined", value), "nullOrUndefined"),
      object: /* @__PURE__ */ __name((value) => assertType(is2.object(value), "Object", value), "object"),
      iterable: /* @__PURE__ */ __name((value) => assertType(is2.iterable(value), "Iterable", value), "iterable"),
      asyncIterable: /* @__PURE__ */ __name((value) => assertType(is2.asyncIterable(value), "AsyncIterable", value), "asyncIterable"),
      generator: /* @__PURE__ */ __name((value) => assertType(is2.generator(value), "Generator", value), "generator"),
      asyncGenerator: /* @__PURE__ */ __name((value) => assertType(is2.asyncGenerator(value), "AsyncGenerator", value), "asyncGenerator"),
      nativePromise: /* @__PURE__ */ __name((value) => assertType(is2.nativePromise(value), "native Promise", value), "nativePromise"),
      promise: /* @__PURE__ */ __name((value) => assertType(is2.promise(value), "Promise", value), "promise"),
      generatorFunction: /* @__PURE__ */ __name((value) => assertType(is2.generatorFunction(value), "GeneratorFunction", value), "generatorFunction"),
      asyncGeneratorFunction: /* @__PURE__ */ __name((value) => assertType(is2.asyncGeneratorFunction(value), "AsyncGeneratorFunction", value), "asyncGeneratorFunction"),
      // eslint-disable-next-line @typescript-eslint/ban-types
      asyncFunction: /* @__PURE__ */ __name((value) => assertType(is2.asyncFunction(value), "AsyncFunction", value), "asyncFunction"),
      // eslint-disable-next-line @typescript-eslint/ban-types
      boundFunction: /* @__PURE__ */ __name((value) => assertType(is2.boundFunction(value), "Function", value), "boundFunction"),
      regExp: /* @__PURE__ */ __name((value) => assertType(is2.regExp(value), "RegExp", value), "regExp"),
      date: /* @__PURE__ */ __name((value) => assertType(is2.date(value), "Date", value), "date"),
      error: /* @__PURE__ */ __name((value) => assertType(is2.error(value), "Error", value), "error"),
      map: /* @__PURE__ */ __name((value) => assertType(is2.map(value), "Map", value), "map"),
      set: /* @__PURE__ */ __name((value) => assertType(is2.set(value), "Set", value), "set"),
      weakMap: /* @__PURE__ */ __name((value) => assertType(is2.weakMap(value), "WeakMap", value), "weakMap"),
      weakSet: /* @__PURE__ */ __name((value) => assertType(is2.weakSet(value), "WeakSet", value), "weakSet"),
      int8Array: /* @__PURE__ */ __name((value) => assertType(is2.int8Array(value), "Int8Array", value), "int8Array"),
      uint8Array: /* @__PURE__ */ __name((value) => assertType(is2.uint8Array(value), "Uint8Array", value), "uint8Array"),
      uint8ClampedArray: /* @__PURE__ */ __name((value) => assertType(is2.uint8ClampedArray(value), "Uint8ClampedArray", value), "uint8ClampedArray"),
      int16Array: /* @__PURE__ */ __name((value) => assertType(is2.int16Array(value), "Int16Array", value), "int16Array"),
      uint16Array: /* @__PURE__ */ __name((value) => assertType(is2.uint16Array(value), "Uint16Array", value), "uint16Array"),
      int32Array: /* @__PURE__ */ __name((value) => assertType(is2.int32Array(value), "Int32Array", value), "int32Array"),
      uint32Array: /* @__PURE__ */ __name((value) => assertType(is2.uint32Array(value), "Uint32Array", value), "uint32Array"),
      float32Array: /* @__PURE__ */ __name((value) => assertType(is2.float32Array(value), "Float32Array", value), "float32Array"),
      float64Array: /* @__PURE__ */ __name((value) => assertType(is2.float64Array(value), "Float64Array", value), "float64Array"),
      bigInt64Array: /* @__PURE__ */ __name((value) => assertType(is2.bigInt64Array(value), "BigInt64Array", value), "bigInt64Array"),
      bigUint64Array: /* @__PURE__ */ __name((value) => assertType(is2.bigUint64Array(value), "BigUint64Array", value), "bigUint64Array"),
      arrayBuffer: /* @__PURE__ */ __name((value) => assertType(is2.arrayBuffer(value), "ArrayBuffer", value), "arrayBuffer"),
      sharedArrayBuffer: /* @__PURE__ */ __name((value) => assertType(is2.sharedArrayBuffer(value), "SharedArrayBuffer", value), "sharedArrayBuffer"),
      dataView: /* @__PURE__ */ __name((value) => assertType(is2.dataView(value), "DataView", value), "dataView"),
      enumCase: /* @__PURE__ */ __name((value, targetEnum) => assertType(is2.enumCase(value, targetEnum), "EnumCase", value), "enumCase"),
      urlInstance: /* @__PURE__ */ __name((value) => assertType(is2.urlInstance(value), "URL", value), "urlInstance"),
      urlString: /* @__PURE__ */ __name((value) => assertType(is2.urlString(value), "string with a URL", value), "urlString"),
      truthy: /* @__PURE__ */ __name((value) => assertType(is2.truthy(value), "truthy", value), "truthy"),
      falsy: /* @__PURE__ */ __name((value) => assertType(is2.falsy(value), "falsy", value), "falsy"),
      nan: /* @__PURE__ */ __name((value) => assertType(is2.nan(value), "NaN", value), "nan"),
      primitive: /* @__PURE__ */ __name((value) => assertType(is2.primitive(value), "primitive", value), "primitive"),
      integer: /* @__PURE__ */ __name((value) => assertType(is2.integer(value), "integer", value), "integer"),
      safeInteger: /* @__PURE__ */ __name((value) => assertType(is2.safeInteger(value), "integer", value), "safeInteger"),
      plainObject: /* @__PURE__ */ __name((value) => assertType(is2.plainObject(value), "plain object", value), "plainObject"),
      typedArray: /* @__PURE__ */ __name((value) => assertType(is2.typedArray(value), "TypedArray", value), "typedArray"),
      arrayLike: /* @__PURE__ */ __name((value) => assertType(is2.arrayLike(value), "array-like", value), "arrayLike"),
      domElement: /* @__PURE__ */ __name((value) => assertType(is2.domElement(value), "HTMLElement", value), "domElement"),
      observable: /* @__PURE__ */ __name((value) => assertType(is2.observable(value), "Observable", value), "observable"),
      nodeStream: /* @__PURE__ */ __name((value) => assertType(is2.nodeStream(value), "Node.js Stream", value), "nodeStream"),
      infinite: /* @__PURE__ */ __name((value) => assertType(is2.infinite(value), "infinite number", value), "infinite"),
      emptyArray: /* @__PURE__ */ __name((value) => assertType(is2.emptyArray(value), "empty array", value), "emptyArray"),
      nonEmptyArray: /* @__PURE__ */ __name((value) => assertType(is2.nonEmptyArray(value), "non-empty array", value), "nonEmptyArray"),
      emptyString: /* @__PURE__ */ __name((value) => assertType(is2.emptyString(value), "empty string", value), "emptyString"),
      emptyStringOrWhitespace: /* @__PURE__ */ __name((value) => assertType(is2.emptyStringOrWhitespace(value), "empty string or whitespace", value), "emptyStringOrWhitespace"),
      nonEmptyString: /* @__PURE__ */ __name((value) => assertType(is2.nonEmptyString(value), "non-empty string", value), "nonEmptyString"),
      nonEmptyStringAndNotWhitespace: /* @__PURE__ */ __name((value) => assertType(is2.nonEmptyStringAndNotWhitespace(value), "non-empty string and not whitespace", value), "nonEmptyStringAndNotWhitespace"),
      emptyObject: /* @__PURE__ */ __name((value) => assertType(is2.emptyObject(value), "empty object", value), "emptyObject"),
      nonEmptyObject: /* @__PURE__ */ __name((value) => assertType(is2.nonEmptyObject(value), "non-empty object", value), "nonEmptyObject"),
      emptySet: /* @__PURE__ */ __name((value) => assertType(is2.emptySet(value), "empty set", value), "emptySet"),
      nonEmptySet: /* @__PURE__ */ __name((value) => assertType(is2.nonEmptySet(value), "non-empty set", value), "nonEmptySet"),
      emptyMap: /* @__PURE__ */ __name((value) => assertType(is2.emptyMap(value), "empty map", value), "emptyMap"),
      nonEmptyMap: /* @__PURE__ */ __name((value) => assertType(is2.nonEmptyMap(value), "non-empty map", value), "nonEmptyMap"),
      propertyKey: /* @__PURE__ */ __name((value) => assertType(is2.propertyKey(value), "PropertyKey", value), "propertyKey"),
      formData: /* @__PURE__ */ __name((value) => assertType(is2.formData(value), "FormData", value), "formData"),
      urlSearchParams: /* @__PURE__ */ __name((value) => assertType(is2.urlSearchParams(value), "URLSearchParams", value), "urlSearchParams"),
      // Numbers.
      evenInteger: /* @__PURE__ */ __name((value) => assertType(is2.evenInteger(value), "even integer", value), "evenInteger"),
      oddInteger: /* @__PURE__ */ __name((value) => assertType(is2.oddInteger(value), "odd integer", value), "oddInteger"),
      // Two arguments.
      directInstanceOf: /* @__PURE__ */ __name((instance, class_) => assertType(is2.directInstanceOf(instance, class_), "T", instance), "directInstanceOf"),
      inRange: /* @__PURE__ */ __name((value, range) => assertType(is2.inRange(value, range), "in range", value), "inRange"),
      // Variadic functions.
      any: /* @__PURE__ */ __name((predicate, ...values) => {
        return assertType(is2.any(predicate, ...values), "predicate returns truthy for any value", values, { multipleValues: true });
      }, "any"),
      all: /* @__PURE__ */ __name((predicate, ...values) => assertType(is2.all(predicate, ...values), "predicate returns truthy for all values", values, { multipleValues: true }), "all")
    };
    Object.defineProperties(is2, {
      class: {
        value: is2.class_
      },
      function: {
        value: is2.function_
      },
      null: {
        value: is2.null_
      }
    });
    Object.defineProperties(exports2.assert, {
      class: {
        value: exports2.assert.class_
      },
      function: {
        value: exports2.assert.function_
      },
      null: {
        value: exports2.assert.null_
      }
    });
    exports2.default = is2;
    module2.exports = is2;
    module2.exports.default = is2;
    module2.exports.assert = exports2.assert;
  }
});

// node_modules/header-generator/node_modules/ow/dist/utils/generate-stack.js
var require_generate_stack = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/utils/generate-stack.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.generateStackTrace = void 0;
    var generateStackTrace2 = /* @__PURE__ */ __name(() => {
      const stack = new RangeError("INTERNAL_OW_ERROR").stack;
      return stack;
    }, "generateStackTrace");
    exports2.generateStackTrace = generateStackTrace2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/argument-error.js
var require_argument_error = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/argument-error.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.ArgumentError = void 0;
    var generate_stack_1 = require_generate_stack();
    var wrapStackTrace2 = /* @__PURE__ */ __name((error, stack) => `${error.name}: ${error.message}
${stack}`, "wrapStackTrace");
    var ArgumentError2 = class extends Error {
      static {
        __name(this, "ArgumentError");
      }
      constructor(message, context2, errors = /* @__PURE__ */ new Map()) {
        super(message);
        Object.defineProperty(this, "validationErrors", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: void 0
        });
        this.name = "ArgumentError";
        if (Error.captureStackTrace) {
          Error.captureStackTrace(this, context2);
        } else {
          this.stack = wrapStackTrace2(this, (0, generate_stack_1.generateStackTrace)());
        }
        this.validationErrors = errors;
      }
    };
    exports2.ArgumentError = ArgumentError2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/utils/random-id.js
var require_random_id = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/utils/random-id.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.default = () => Math.random().toString(16).slice(2);
  }
});

// node_modules/header-generator/node_modules/ow/dist/operators/not.js
var require_not = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/operators/not.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.not = void 0;
    var random_id_1 = require_random_id();
    var predicate_1 = require_predicate();
    var not2 = /* @__PURE__ */ __name((predicate) => {
      const originalAddValidator = predicate.addValidator;
      predicate.addValidator = (validator) => {
        const { validator: fn, message, negatedMessage } = validator;
        const placeholder = (0, random_id_1.default)();
        validator.message = (value, label) => negatedMessage ? negatedMessage(value, label) : message(value, placeholder).replace(/ to /, "$&not ").replace(placeholder, label);
        validator.validator = (value) => !fn(value);
        predicate[predicate_1.validatorSymbol].push(validator);
        predicate.addValidator = originalAddValidator;
        return predicate;
      };
      return predicate;
    }, "not");
    exports2.not = not2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/base-predicate.js
var require_base_predicate = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/base-predicate.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isPredicate = exports2.testSymbol = void 0;
    exports2.testSymbol = /* @__PURE__ */ Symbol("test");
    var isPredicate2 = /* @__PURE__ */ __name((value) => Boolean(value[exports2.testSymbol]), "isPredicate");
    exports2.isPredicate = isPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/utils/generate-argument-error-message.js
var require_generate_argument_error_message = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/utils/generate-argument-error-message.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.generateArgumentErrorMessage = void 0;
    var generateArgumentErrorMessage2 = /* @__PURE__ */ __name((errors, isAny2 = false) => {
      const message = [];
      const errorArray = [...errors.entries()];
      const anyErrorWithoutOneItemOnly = errorArray.some(([, array]) => array.size !== 1);
      if (errorArray.length === 1) {
        const [, returnedErrors] = errorArray[0];
        if (!isAny2 && returnedErrors.size === 1) {
          const [errorMessage] = returnedErrors;
          return errorMessage;
        }
        for (const entry of returnedErrors) {
          message.push(`${isAny2 ? "  - " : ""}${entry}`);
        }
        return message.join("\n");
      }
      if (!anyErrorWithoutOneItemOnly) {
        return errorArray.map(([, [item]]) => `  - ${item}`).join("\n");
      }
      for (const [key, value] of errorArray) {
        message.push(`Errors from the "${key}" predicate:`);
        for (const entry of value) {
          message.push(`  - ${entry}`);
        }
      }
      return message.join("\n");
    }, "generateArgumentErrorMessage");
    exports2.generateArgumentErrorMessage = generateArgumentErrorMessage2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/predicate.js
var require_predicate = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/predicate.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.Predicate = exports2.validatorSymbol = void 0;
    var is_1 = require_dist();
    var argument_error_1 = require_argument_error();
    var not_1 = require_not();
    var base_predicate_1 = require_base_predicate();
    var generate_argument_error_message_1 = require_generate_argument_error_message();
    exports2.validatorSymbol = /* @__PURE__ */ Symbol("validators");
    var Predicate2 = class {
      static {
        __name(this, "Predicate");
      }
      constructor(type, options = {}) {
        Object.defineProperty(this, "type", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: type
        });
        Object.defineProperty(this, "options", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: options
        });
        Object.defineProperty(this, "context", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: {
            validators: []
          }
        });
        this.context = {
          ...this.context,
          ...this.options
        };
        const typeString = this.type.charAt(0).toLowerCase() + this.type.slice(1);
        this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => {
            const label_ = label === null || label === void 0 ? void 0 : label.slice(this.type.length + 1);
            return `Expected ${label_ || "argument"} to be of type \`${this.type}\` but received type \`${(0, is_1.default)(value)}\``;
          }, "message"),
          validator: /* @__PURE__ */ __name((value) => is_1.default[typeString](value), "validator")
        });
      }
      /**
      @hidden
      */
      [base_predicate_1.testSymbol](value, main, label, idLabel) {
        const errors = /* @__PURE__ */ new Map();
        for (const { validator, message } of this.context.validators) {
          if (this.options.optional === true && value === void 0) {
            continue;
          }
          let result;
          try {
            result = validator(value);
          } catch (error) {
            result = error;
          }
          if (result === true) {
            continue;
          }
          const label2 = is_1.default.function_(label) ? label() : label;
          const labelWithTick = label2 && idLabel ? `\`${label2}\`` : label2;
          const label_ = labelWithTick ? `${this.type} ${labelWithTick}` : this.type;
          const mapKey = label2 || this.type;
          const currentErrors = errors.get(mapKey);
          const errorMessage = message(value, label_, result);
          if (currentErrors) {
            currentErrors.add(errorMessage);
          } else {
            errors.set(mapKey, /* @__PURE__ */ new Set([errorMessage]));
          }
        }
        if (errors.size > 0) {
          const message = (0, generate_argument_error_message_1.generateArgumentErrorMessage)(errors);
          throw new argument_error_1.ArgumentError(message, main, errors);
        }
      }
      /**
      @hidden
      */
      get [exports2.validatorSymbol]() {
        return this.context.validators;
      }
      /**
      Invert the following validators.
      */
      get not() {
        return (0, not_1.not)(this);
      }
      /**
          Test if the value matches a custom validation function. The validation function should return an object containing a `validator` and `message`. If the `validator` is `false`, the validation fails and the `message` will be used as error message. If the `message` is a function, the function is invoked with the `label` as argument to let you further customize the error message.
      
          @param customValidator - Custom validation function.
          */
      validate(customValidator) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, error) => typeof error === "string" ? `(${label}) ${error}` : error(label), "message"),
          validator: /* @__PURE__ */ __name((value) => {
            const { message, validator } = customValidator(value);
            if (validator) {
              return true;
            }
            return message;
          }, "validator")
        });
      }
      /**
          Test if the value matches a custom validation function. The validation function should return `true` if the value passes the function. If the function either returns `false` or a string, the function fails and the string will be used as error message.
      
          @param validator - Validation function.
          */
      is(validator) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label, error) => error ? `(${label}) ${error}` : `Expected ${label} \`${value}\` to pass custom validation function`, "message"),
          validator
        });
      }
      /**
          Provide a new error message to be thrown when the validation fails.
      
          @param newMessage - Either a string containing the new message or a function returning the new message.
      
          @example
          ```
          ow('🌈', 'unicorn', ow.string.equals('🦄').message('Expected unicorn, got rainbow'));
          //=> ArgumentError: Expected unicorn, got rainbow
          ```
      
          @example
          ```
          ow('🌈', ow.string.minLength(5).message((value, label) => `Expected ${label}, to have a minimum length of 5, got \`${value}\``));
          //=> ArgumentError: Expected string, to be have a minimum length of 5, got `🌈`
          ```
          */
      message(newMessage) {
        const { validators } = this.context;
        validators[validators.length - 1].message = (value, label) => {
          if (typeof newMessage === "function") {
            return newMessage(value, label);
          }
          return newMessage;
        };
        return this;
      }
      /**
          Register a new validator.
      
          @param validator - Validator to register.
          */
      addValidator(validator) {
        this.context.validators.push(validator);
        return this;
      }
    };
    exports2.Predicate = Predicate2;
  }
});

// node_modules/vali-date/index.js
var require_vali_date = __commonJS({
  "node_modules/vali-date/index.js"(exports2, module2) {
    "use strict";
    module2.exports = function(str) {
      return !isNaN(Date.parse(str));
    };
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/string.js
var require_string = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/string.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.StringPredicate = void 0;
    var is_1 = require_dist();
    var valiDate = require_vali_date();
    var predicate_1 = require_predicate();
    var StringPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "StringPredicate");
      }
      /**
      @hidden
      */
      constructor(options) {
        super("string", options);
      }
      /**
          Test a string to have a specific length.
      
          @param length - The length of the string.
          */
      length(length) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have length \`${length}\`, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.length === length, "validator")
        });
      }
      /**
          Test a string to have a minimum length.
      
          @param length - The minimum length of the string.
          */
      minLength(length) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum length of \`${length}\`, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.length >= length, "validator"),
          negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum length of \`${length - 1}\`, got \`${value}\``, "negatedMessage")
        });
      }
      /**
          Test a string to have a maximum length.
      
          @param length - The maximum length of the string.
          */
      maxLength(length) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum length of \`${length}\`, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.length <= length, "validator"),
          negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum length of \`${length + 1}\`, got \`${value}\``, "negatedMessage")
        });
      }
      /**
          Test a string against a regular expression.
      
          @param regex - The regular expression to match the value with.
          */
      matches(regex) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to match \`${regex}\`, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => regex.test(value), "validator")
        });
      }
      /**
          Test a string to start with a specific value.
      
          @param searchString - The value that should be the start of the string.
          */
      startsWith(searchString) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to start with \`${searchString}\`, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.startsWith(searchString), "validator")
        });
      }
      /**
          Test a string to end with a specific value.
      
          @param searchString - The value that should be the end of the string.
          */
      endsWith(searchString) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to end with \`${searchString}\`, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.endsWith(searchString), "validator")
        });
      }
      /**
          Test a string to include a specific value.
      
          @param searchString - The value that should be included in the string.
          */
      includes(searchString) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to include \`${searchString}\`, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.includes(searchString), "validator")
        });
      }
      /**
          Test if the string is an element of the provided list.
      
          @param list - List of possible values.
          */
      oneOf(list) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => {
            let printedList = JSON.stringify(list);
            if (list.length > 10) {
              const overflow = list.length - 10;
              printedList = JSON.stringify(list.slice(0, 10)).replace(/]$/, `,\u2026+${overflow} more]`);
            }
            return `Expected ${label} to be one of \`${printedList}\`, got \`${value}\``;
          }, "message"),
          validator: /* @__PURE__ */ __name((value) => list.includes(value), "validator")
        });
      }
      /**
      Test a string to be empty.
      */
      get empty() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be empty, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value === "", "validator")
        });
      }
      /**
      Test a string to be not empty.
      */
      get nonEmpty() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to not be empty`, "message"),
          validator: /* @__PURE__ */ __name((value) => value !== "", "validator")
        });
      }
      /**
          Test a string to be equal to a specified string.
      
          @param expected - Expected value to match.
          */
      equals(expected) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be equal to \`${expected}\`, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value === expected, "validator")
        });
      }
      /**
      Test a string to be alphanumeric.
      */
      get alphanumeric() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be alphanumeric, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => /^[a-z\d]+$/i.test(value), "validator")
        });
      }
      /**
      Test a string to be alphabetical.
      */
      get alphabetical() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be alphabetical, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => /^[a-z]+$/gi.test(value), "validator")
        });
      }
      /**
      Test a string to be numeric.
      */
      get numeric() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be numeric, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => /^[+-]?\d+$/i.test(value), "validator")
        });
      }
      /**
      Test a string to be a valid date.
      */
      get date() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be a date, got \`${value}\``, "message"),
          validator: valiDate
        });
      }
      /**
      Test a non-empty string to be lowercase. Matching both alphabetical & numbers.
      */
      get lowercase() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be lowercase, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.trim() !== "" && value === value.toLowerCase(), "validator")
        });
      }
      /**
      Test a non-empty string to be uppercase. Matching both alphabetical & numbers.
      */
      get uppercase() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be uppercase, got \`${value}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.trim() !== "" && value === value.toUpperCase(), "validator")
        });
      }
      /**
      Test a string to be a valid URL.
      */
      get url() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be a URL, got \`${value}\``, "message"),
          validator: is_1.default.urlString
        });
      }
    };
    exports2.StringPredicate = StringPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/number.js
var require_number = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/number.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.NumberPredicate = void 0;
    var is_1 = require_dist();
    var predicate_1 = require_predicate();
    var NumberPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "NumberPredicate");
      }
      /**
      @hidden
      */
      constructor(options) {
        super("number", options);
      }
      /**
          Test a number to be in a specified range.
      
          @param start - Start of the range.
          @param end - End of the range.
          */
      inRange(start, end) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be in range [${start}..${end}], got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => is_1.default.inRange(value, [start, end]), "validator")
        });
      }
      /**
          Test a number to be greater than the provided value.
      
          @param number - Minimum value.
          */
      greaterThan(number) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be greater than ${number}, got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => value > number, "validator")
        });
      }
      /**
          Test a number to be greater than or equal to the provided value.
      
          @param number - Minimum value.
          */
      greaterThanOrEqual(number) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be greater than or equal to ${number}, got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => value >= number, "validator")
        });
      }
      /**
          Test a number to be less than the provided value.
      
          @param number - Maximum value.
          */
      lessThan(number) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be less than ${number}, got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => value < number, "validator")
        });
      }
      /**
          Test a number to be less than or equal to the provided value.
      
          @param number - Minimum value.
          */
      lessThanOrEqual(number) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be less than or equal to ${number}, got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => value <= number, "validator")
        });
      }
      /**
          Test a number to be equal to a specified number.
      
          @param expected - Expected value to match.
          */
      equal(expected) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be equal to ${expected}, got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => value === expected, "validator")
        });
      }
      /**
          Test if a number is an element of the provided list.
      
          @param list - List of possible values.
          */
      oneOf(list) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => {
            let printedList = JSON.stringify(list);
            if (list.length > 10) {
              const overflow = list.length - 10;
              printedList = JSON.stringify(list.slice(0, 10)).replace(/]$/, `,\u2026+${overflow} more]`);
            }
            return `Expected ${label} to be one of \`${printedList}\`, got ${value}`;
          }, "message"),
          validator: /* @__PURE__ */ __name((value) => list.includes(value), "validator")
        });
      }
      /**
      Test a number to be an integer.
      */
      get integer() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be an integer, got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => is_1.default.integer(value), "validator")
        });
      }
      /**
      Test a number to be finite.
      */
      get finite() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be finite, got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => !is_1.default.infinite(value), "validator")
        });
      }
      /**
      Test a number to be infinite.
      */
      get infinite() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be infinite, got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => is_1.default.infinite(value), "validator")
        });
      }
      /**
      Test a number to be positive.
      */
      get positive() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be positive, got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => value > 0, "validator")
        });
      }
      /**
      Test a number to be negative.
      */
      get negative() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be negative, got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => value < 0, "validator")
        });
      }
      /**
      Test a number to be an integer or infinite.
      */
      get integerOrInfinite() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be an integer or infinite, got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => is_1.default.integer(value) || is_1.default.infinite(value), "validator")
        });
      }
      /**
      Test a number to be in a valid range for a 8-bit unsigned integer.
      */
      get uint8() {
        return this.integer.inRange(0, 255);
      }
      /**
      Test a number to be in a valid range for a 16-bit unsigned integer.
      */
      get uint16() {
        return this.integer.inRange(0, 65535);
      }
      /**
      Test a number to be in a valid range for a 32-bit unsigned integer.
      */
      get uint32() {
        return this.integer.inRange(0, 4294967295);
      }
      /**
      Test a number to be in a valid range for a 8-bit signed integer.
      */
      get int8() {
        return this.integer.inRange(-128, 127);
      }
      /**
      Test a number to be in a valid range for a 16-bit signed integer.
      */
      get int16() {
        return this.integer.inRange(-32768, 32767);
      }
      /**
      Test a number to be in a valid range for a 32-bit signed integer.
      */
      get int32() {
        return this.integer.inRange(-2147483648, 2147483647);
      }
    };
    exports2.NumberPredicate = NumberPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/bigint.js
var require_bigint = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/bigint.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.BigIntPredicate = void 0;
    var predicate_1 = require_predicate();
    var BigIntPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "BigIntPredicate");
      }
      /**
      @hidden
      */
      constructor(options) {
        super("bigint", options);
      }
    };
    exports2.BigIntPredicate = BigIntPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/boolean.js
var require_boolean = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/boolean.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.BooleanPredicate = void 0;
    var predicate_1 = require_predicate();
    var BooleanPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "BooleanPredicate");
      }
      /**
      @hidden
      */
      constructor(options) {
        super("boolean", options);
      }
      /**
      Test a boolean to be true.
      */
      get true() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be true, got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => value, "validator")
        });
      }
      /**
      Test a boolean to be false.
      */
      get false() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be false, got ${value}`, "message"),
          validator: /* @__PURE__ */ __name((value) => !value, "validator")
        });
      }
    };
    exports2.BooleanPredicate = BooleanPredicate2;
  }
});

// node_modules/lodash.isequal/index.js
var require_lodash = __commonJS({
  "node_modules/lodash.isequal/index.js"(exports2, module2) {
    var LARGE_ARRAY_SIZE = 200;
    var HASH_UNDEFINED = "__lodash_hash_undefined__";
    var COMPARE_PARTIAL_FLAG = 1;
    var COMPARE_UNORDERED_FLAG = 2;
    var MAX_SAFE_INTEGER = 9007199254740991;
    var argsTag = "[object Arguments]";
    var arrayTag = "[object Array]";
    var asyncTag = "[object AsyncFunction]";
    var boolTag = "[object Boolean]";
    var dateTag = "[object Date]";
    var errorTag = "[object Error]";
    var funcTag = "[object Function]";
    var genTag = "[object GeneratorFunction]";
    var mapTag = "[object Map]";
    var numberTag = "[object Number]";
    var nullTag = "[object Null]";
    var objectTag = "[object Object]";
    var promiseTag = "[object Promise]";
    var proxyTag = "[object Proxy]";
    var regexpTag = "[object RegExp]";
    var setTag = "[object Set]";
    var stringTag = "[object String]";
    var symbolTag = "[object Symbol]";
    var undefinedTag = "[object Undefined]";
    var weakMapTag = "[object WeakMap]";
    var arrayBufferTag = "[object ArrayBuffer]";
    var dataViewTag = "[object DataView]";
    var float32Tag = "[object Float32Array]";
    var float64Tag = "[object Float64Array]";
    var int8Tag = "[object Int8Array]";
    var int16Tag = "[object Int16Array]";
    var int32Tag = "[object Int32Array]";
    var uint8Tag = "[object Uint8Array]";
    var uint8ClampedTag = "[object Uint8ClampedArray]";
    var uint16Tag = "[object Uint16Array]";
    var uint32Tag = "[object Uint32Array]";
    var reRegExpChar = /[\\^$.*+?()[\]{}|]/g;
    var reIsHostCtor = /^\[object .+?Constructor\]$/;
    var reIsUint = /^(?:0|[1-9]\d*)$/;
    var typedArrayTags = {};
    typedArrayTags[float32Tag] = typedArrayTags[float64Tag] = typedArrayTags[int8Tag] = typedArrayTags[int16Tag] = typedArrayTags[int32Tag] = typedArrayTags[uint8Tag] = typedArrayTags[uint8ClampedTag] = typedArrayTags[uint16Tag] = typedArrayTags[uint32Tag] = true;
    typedArrayTags[argsTag] = typedArrayTags[arrayTag] = typedArrayTags[arrayBufferTag] = typedArrayTags[boolTag] = typedArrayTags[dataViewTag] = typedArrayTags[dateTag] = typedArrayTags[errorTag] = typedArrayTags[funcTag] = typedArrayTags[mapTag] = typedArrayTags[numberTag] = typedArrayTags[objectTag] = typedArrayTags[regexpTag] = typedArrayTags[setTag] = typedArrayTags[stringTag] = typedArrayTags[weakMapTag] = false;
    var freeGlobal = typeof global == "object" && global && global.Object === Object && global;
    var freeSelf = typeof self == "object" && self && self.Object === Object && self;
    var root = freeGlobal || freeSelf || Function("return this")();
    var freeExports = typeof exports2 == "object" && exports2 && !exports2.nodeType && exports2;
    var freeModule = freeExports && typeof module2 == "object" && module2 && !module2.nodeType && module2;
    var moduleExports = freeModule && freeModule.exports === freeExports;
    var freeProcess = moduleExports && freeGlobal.process;
    var nodeUtil = (function() {
      try {
        return freeProcess && freeProcess.binding && freeProcess.binding("util");
      } catch (e) {
      }
    })();
    var nodeIsTypedArray = nodeUtil && nodeUtil.isTypedArray;
    function arrayFilter(array, predicate) {
      var index = -1, length = array == null ? 0 : array.length, resIndex = 0, result = [];
      while (++index < length) {
        var value = array[index];
        if (predicate(value, index, array)) {
          result[resIndex++] = value;
        }
      }
      return result;
    }
    __name(arrayFilter, "arrayFilter");
    function arrayPush(array, values) {
      var index = -1, length = values.length, offset = array.length;
      while (++index < length) {
        array[offset + index] = values[index];
      }
      return array;
    }
    __name(arrayPush, "arrayPush");
    function arraySome(array, predicate) {
      var index = -1, length = array == null ? 0 : array.length;
      while (++index < length) {
        if (predicate(array[index], index, array)) {
          return true;
        }
      }
      return false;
    }
    __name(arraySome, "arraySome");
    function baseTimes(n2, iteratee) {
      var index = -1, result = Array(n2);
      while (++index < n2) {
        result[index] = iteratee(index);
      }
      return result;
    }
    __name(baseTimes, "baseTimes");
    function baseUnary(func) {
      return function(value) {
        return func(value);
      };
    }
    __name(baseUnary, "baseUnary");
    function cacheHas(cache, key) {
      return cache.has(key);
    }
    __name(cacheHas, "cacheHas");
    function getValue(object, key) {
      return object == null ? void 0 : object[key];
    }
    __name(getValue, "getValue");
    function mapToArray(map) {
      var index = -1, result = Array(map.size);
      map.forEach(function(value, key) {
        result[++index] = [key, value];
      });
      return result;
    }
    __name(mapToArray, "mapToArray");
    function overArg(func, transform) {
      return function(arg) {
        return func(transform(arg));
      };
    }
    __name(overArg, "overArg");
    function setToArray(set) {
      var index = -1, result = Array(set.size);
      set.forEach(function(value) {
        result[++index] = value;
      });
      return result;
    }
    __name(setToArray, "setToArray");
    var arrayProto = Array.prototype;
    var funcProto = Function.prototype;
    var objectProto = Object.prototype;
    var coreJsData = root["__core-js_shared__"];
    var funcToString = funcProto.toString;
    var hasOwnProperty2 = objectProto.hasOwnProperty;
    var maskSrcKey = (function() {
      var uid = /[^.]+$/.exec(coreJsData && coreJsData.keys && coreJsData.keys.IE_PROTO || "");
      return uid ? "Symbol(src)_1." + uid : "";
    })();
    var nativeObjectToString = objectProto.toString;
    var reIsNative = RegExp(
      "^" + funcToString.call(hasOwnProperty2).replace(reRegExpChar, "\\$&").replace(/hasOwnProperty|(function).*?(?=\\\()| for .+?(?=\\\])/g, "$1.*?") + "$"
    );
    var Buffer4 = moduleExports ? root.Buffer : void 0;
    var Symbol2 = root.Symbol;
    var Uint8Array2 = root.Uint8Array;
    var propertyIsEnumerable2 = objectProto.propertyIsEnumerable;
    var splice = arrayProto.splice;
    var symToStringTag = Symbol2 ? Symbol2.toStringTag : void 0;
    var nativeGetSymbols = Object.getOwnPropertySymbols;
    var nativeIsBuffer = Buffer4 ? Buffer4.isBuffer : void 0;
    var nativeKeys = overArg(Object.keys, Object);
    var DataView = getNative(root, "DataView");
    var Map2 = getNative(root, "Map");
    var Promise2 = getNative(root, "Promise");
    var Set2 = getNative(root, "Set");
    var WeakMap2 = getNative(root, "WeakMap");
    var nativeCreate = getNative(Object, "create");
    var dataViewCtorString = toSource(DataView);
    var mapCtorString = toSource(Map2);
    var promiseCtorString = toSource(Promise2);
    var setCtorString = toSource(Set2);
    var weakMapCtorString = toSource(WeakMap2);
    var symbolProto = Symbol2 ? Symbol2.prototype : void 0;
    var symbolValueOf = symbolProto ? symbolProto.valueOf : void 0;
    function Hash(entries2) {
      var index = -1, length = entries2 == null ? 0 : entries2.length;
      this.clear();
      while (++index < length) {
        var entry = entries2[index];
        this.set(entry[0], entry[1]);
      }
    }
    __name(Hash, "Hash");
    function hashClear() {
      this.__data__ = nativeCreate ? nativeCreate(null) : {};
      this.size = 0;
    }
    __name(hashClear, "hashClear");
    function hashDelete(key) {
      var result = this.has(key) && delete this.__data__[key];
      this.size -= result ? 1 : 0;
      return result;
    }
    __name(hashDelete, "hashDelete");
    function hashGet(key) {
      var data = this.__data__;
      if (nativeCreate) {
        var result = data[key];
        return result === HASH_UNDEFINED ? void 0 : result;
      }
      return hasOwnProperty2.call(data, key) ? data[key] : void 0;
    }
    __name(hashGet, "hashGet");
    function hashHas(key) {
      var data = this.__data__;
      return nativeCreate ? data[key] !== void 0 : hasOwnProperty2.call(data, key);
    }
    __name(hashHas, "hashHas");
    function hashSet(key, value) {
      var data = this.__data__;
      this.size += this.has(key) ? 0 : 1;
      data[key] = nativeCreate && value === void 0 ? HASH_UNDEFINED : value;
      return this;
    }
    __name(hashSet, "hashSet");
    Hash.prototype.clear = hashClear;
    Hash.prototype["delete"] = hashDelete;
    Hash.prototype.get = hashGet;
    Hash.prototype.has = hashHas;
    Hash.prototype.set = hashSet;
    function ListCache(entries2) {
      var index = -1, length = entries2 == null ? 0 : entries2.length;
      this.clear();
      while (++index < length) {
        var entry = entries2[index];
        this.set(entry[0], entry[1]);
      }
    }
    __name(ListCache, "ListCache");
    function listCacheClear() {
      this.__data__ = [];
      this.size = 0;
    }
    __name(listCacheClear, "listCacheClear");
    function listCacheDelete(key) {
      var data = this.__data__, index = assocIndexOf(data, key);
      if (index < 0) {
        return false;
      }
      var lastIndex = data.length - 1;
      if (index == lastIndex) {
        data.pop();
      } else {
        splice.call(data, index, 1);
      }
      --this.size;
      return true;
    }
    __name(listCacheDelete, "listCacheDelete");
    function listCacheGet(key) {
      var data = this.__data__, index = assocIndexOf(data, key);
      return index < 0 ? void 0 : data[index][1];
    }
    __name(listCacheGet, "listCacheGet");
    function listCacheHas(key) {
      return assocIndexOf(this.__data__, key) > -1;
    }
    __name(listCacheHas, "listCacheHas");
    function listCacheSet(key, value) {
      var data = this.__data__, index = assocIndexOf(data, key);
      if (index < 0) {
        ++this.size;
        data.push([key, value]);
      } else {
        data[index][1] = value;
      }
      return this;
    }
    __name(listCacheSet, "listCacheSet");
    ListCache.prototype.clear = listCacheClear;
    ListCache.prototype["delete"] = listCacheDelete;
    ListCache.prototype.get = listCacheGet;
    ListCache.prototype.has = listCacheHas;
    ListCache.prototype.set = listCacheSet;
    function MapCache(entries2) {
      var index = -1, length = entries2 == null ? 0 : entries2.length;
      this.clear();
      while (++index < length) {
        var entry = entries2[index];
        this.set(entry[0], entry[1]);
      }
    }
    __name(MapCache, "MapCache");
    function mapCacheClear() {
      this.size = 0;
      this.__data__ = {
        "hash": new Hash(),
        "map": new (Map2 || ListCache)(),
        "string": new Hash()
      };
    }
    __name(mapCacheClear, "mapCacheClear");
    function mapCacheDelete(key) {
      var result = getMapData(this, key)["delete"](key);
      this.size -= result ? 1 : 0;
      return result;
    }
    __name(mapCacheDelete, "mapCacheDelete");
    function mapCacheGet(key) {
      return getMapData(this, key).get(key);
    }
    __name(mapCacheGet, "mapCacheGet");
    function mapCacheHas(key) {
      return getMapData(this, key).has(key);
    }
    __name(mapCacheHas, "mapCacheHas");
    function mapCacheSet(key, value) {
      var data = getMapData(this, key), size = data.size;
      data.set(key, value);
      this.size += data.size == size ? 0 : 1;
      return this;
    }
    __name(mapCacheSet, "mapCacheSet");
    MapCache.prototype.clear = mapCacheClear;
    MapCache.prototype["delete"] = mapCacheDelete;
    MapCache.prototype.get = mapCacheGet;
    MapCache.prototype.has = mapCacheHas;
    MapCache.prototype.set = mapCacheSet;
    function SetCache(values) {
      var index = -1, length = values == null ? 0 : values.length;
      this.__data__ = new MapCache();
      while (++index < length) {
        this.add(values[index]);
      }
    }
    __name(SetCache, "SetCache");
    function setCacheAdd(value) {
      this.__data__.set(value, HASH_UNDEFINED);
      return this;
    }
    __name(setCacheAdd, "setCacheAdd");
    function setCacheHas(value) {
      return this.__data__.has(value);
    }
    __name(setCacheHas, "setCacheHas");
    SetCache.prototype.add = SetCache.prototype.push = setCacheAdd;
    SetCache.prototype.has = setCacheHas;
    function Stack(entries2) {
      var data = this.__data__ = new ListCache(entries2);
      this.size = data.size;
    }
    __name(Stack, "Stack");
    function stackClear() {
      this.__data__ = new ListCache();
      this.size = 0;
    }
    __name(stackClear, "stackClear");
    function stackDelete(key) {
      var data = this.__data__, result = data["delete"](key);
      this.size = data.size;
      return result;
    }
    __name(stackDelete, "stackDelete");
    function stackGet(key) {
      return this.__data__.get(key);
    }
    __name(stackGet, "stackGet");
    function stackHas(key) {
      return this.__data__.has(key);
    }
    __name(stackHas, "stackHas");
    function stackSet(key, value) {
      var data = this.__data__;
      if (data instanceof ListCache) {
        var pairs = data.__data__;
        if (!Map2 || pairs.length < LARGE_ARRAY_SIZE - 1) {
          pairs.push([key, value]);
          this.size = ++data.size;
          return this;
        }
        data = this.__data__ = new MapCache(pairs);
      }
      data.set(key, value);
      this.size = data.size;
      return this;
    }
    __name(stackSet, "stackSet");
    Stack.prototype.clear = stackClear;
    Stack.prototype["delete"] = stackDelete;
    Stack.prototype.get = stackGet;
    Stack.prototype.has = stackHas;
    Stack.prototype.set = stackSet;
    function arrayLikeKeys(value, inherited) {
      var isArr = isArray2(value), isArg = !isArr && isArguments(value), isBuff = !isArr && !isArg && isBuffer2(value), isType = !isArr && !isArg && !isBuff && isTypedArray2(value), skipIndexes = isArr || isArg || isBuff || isType, result = skipIndexes ? baseTimes(value.length, String) : [], length = result.length;
      for (var key in value) {
        if ((inherited || hasOwnProperty2.call(value, key)) && !(skipIndexes && // Safari 9 has enumerable `arguments.length` in strict mode.
        (key == "length" || // Node.js 0.10 has enumerable non-index properties on buffers.
        isBuff && (key == "offset" || key == "parent") || // PhantomJS 2 has enumerable non-index properties on typed arrays.
        isType && (key == "buffer" || key == "byteLength" || key == "byteOffset") || // Skip index properties.
        isIndex(key, length)))) {
          result.push(key);
        }
      }
      return result;
    }
    __name(arrayLikeKeys, "arrayLikeKeys");
    function assocIndexOf(array, key) {
      var length = array.length;
      while (length--) {
        if (eq(array[length][0], key)) {
          return length;
        }
      }
      return -1;
    }
    __name(assocIndexOf, "assocIndexOf");
    function baseGetAllKeys(object, keysFunc, symbolsFunc) {
      var result = keysFunc(object);
      return isArray2(object) ? result : arrayPush(result, symbolsFunc(object));
    }
    __name(baseGetAllKeys, "baseGetAllKeys");
    function baseGetTag(value) {
      if (value == null) {
        return value === void 0 ? undefinedTag : nullTag;
      }
      return symToStringTag && symToStringTag in Object(value) ? getRawTag(value) : objectToString2(value);
    }
    __name(baseGetTag, "baseGetTag");
    function baseIsArguments(value) {
      return isObjectLike(value) && baseGetTag(value) == argsTag;
    }
    __name(baseIsArguments, "baseIsArguments");
    function baseIsEqual(value, other, bitmask, customizer, stack) {
      if (value === other) {
        return true;
      }
      if (value == null || other == null || !isObjectLike(value) && !isObjectLike(other)) {
        return value !== value && other !== other;
      }
      return baseIsEqualDeep(value, other, bitmask, customizer, baseIsEqual, stack);
    }
    __name(baseIsEqual, "baseIsEqual");
    function baseIsEqualDeep(object, other, bitmask, customizer, equalFunc, stack) {
      var objIsArr = isArray2(object), othIsArr = isArray2(other), objTag = objIsArr ? arrayTag : getTag(object), othTag = othIsArr ? arrayTag : getTag(other);
      objTag = objTag == argsTag ? objectTag : objTag;
      othTag = othTag == argsTag ? objectTag : othTag;
      var objIsObj = objTag == objectTag, othIsObj = othTag == objectTag, isSameTag = objTag == othTag;
      if (isSameTag && isBuffer2(object)) {
        if (!isBuffer2(other)) {
          return false;
        }
        objIsArr = true;
        objIsObj = false;
      }
      if (isSameTag && !objIsObj) {
        stack || (stack = new Stack());
        return objIsArr || isTypedArray2(object) ? equalArrays(object, other, bitmask, customizer, equalFunc, stack) : equalByTag(object, other, objTag, bitmask, customizer, equalFunc, stack);
      }
      if (!(bitmask & COMPARE_PARTIAL_FLAG)) {
        var objIsWrapped = objIsObj && hasOwnProperty2.call(object, "__wrapped__"), othIsWrapped = othIsObj && hasOwnProperty2.call(other, "__wrapped__");
        if (objIsWrapped || othIsWrapped) {
          var objUnwrapped = objIsWrapped ? object.value() : object, othUnwrapped = othIsWrapped ? other.value() : other;
          stack || (stack = new Stack());
          return equalFunc(objUnwrapped, othUnwrapped, bitmask, customizer, stack);
        }
      }
      if (!isSameTag) {
        return false;
      }
      stack || (stack = new Stack());
      return equalObjects(object, other, bitmask, customizer, equalFunc, stack);
    }
    __name(baseIsEqualDeep, "baseIsEqualDeep");
    function baseIsNative(value) {
      if (!isObject3(value) || isMasked(value)) {
        return false;
      }
      var pattern = isFunction3(value) ? reIsNative : reIsHostCtor;
      return pattern.test(toSource(value));
    }
    __name(baseIsNative, "baseIsNative");
    function baseIsTypedArray(value) {
      return isObjectLike(value) && isLength(value.length) && !!typedArrayTags[baseGetTag(value)];
    }
    __name(baseIsTypedArray, "baseIsTypedArray");
    function baseKeys(object) {
      if (!isPrototype(object)) {
        return nativeKeys(object);
      }
      var result = [];
      for (var key in Object(object)) {
        if (hasOwnProperty2.call(object, key) && key != "constructor") {
          result.push(key);
        }
      }
      return result;
    }
    __name(baseKeys, "baseKeys");
    function equalArrays(array, other, bitmask, customizer, equalFunc, stack) {
      var isPartial = bitmask & COMPARE_PARTIAL_FLAG, arrLength = array.length, othLength = other.length;
      if (arrLength != othLength && !(isPartial && othLength > arrLength)) {
        return false;
      }
      var stacked = stack.get(array);
      if (stacked && stack.get(other)) {
        return stacked == other;
      }
      var index = -1, result = true, seen = bitmask & COMPARE_UNORDERED_FLAG ? new SetCache() : void 0;
      stack.set(array, other);
      stack.set(other, array);
      while (++index < arrLength) {
        var arrValue = array[index], othValue = other[index];
        if (customizer) {
          var compared = isPartial ? customizer(othValue, arrValue, index, other, array, stack) : customizer(arrValue, othValue, index, array, other, stack);
        }
        if (compared !== void 0) {
          if (compared) {
            continue;
          }
          result = false;
          break;
        }
        if (seen) {
          if (!arraySome(other, function(othValue2, othIndex) {
            if (!cacheHas(seen, othIndex) && (arrValue === othValue2 || equalFunc(arrValue, othValue2, bitmask, customizer, stack))) {
              return seen.push(othIndex);
            }
          })) {
            result = false;
            break;
          }
        } else if (!(arrValue === othValue || equalFunc(arrValue, othValue, bitmask, customizer, stack))) {
          result = false;
          break;
        }
      }
      stack["delete"](array);
      stack["delete"](other);
      return result;
    }
    __name(equalArrays, "equalArrays");
    function equalByTag(object, other, tag, bitmask, customizer, equalFunc, stack) {
      switch (tag) {
        case dataViewTag:
          if (object.byteLength != other.byteLength || object.byteOffset != other.byteOffset) {
            return false;
          }
          object = object.buffer;
          other = other.buffer;
        case arrayBufferTag:
          if (object.byteLength != other.byteLength || !equalFunc(new Uint8Array2(object), new Uint8Array2(other))) {
            return false;
          }
          return true;
        case boolTag:
        case dateTag:
        case numberTag:
          return eq(+object, +other);
        case errorTag:
          return object.name == other.name && object.message == other.message;
        case regexpTag:
        case stringTag:
          return object == other + "";
        case mapTag:
          var convert = mapToArray;
        case setTag:
          var isPartial = bitmask & COMPARE_PARTIAL_FLAG;
          convert || (convert = setToArray);
          if (object.size != other.size && !isPartial) {
            return false;
          }
          var stacked = stack.get(object);
          if (stacked) {
            return stacked == other;
          }
          bitmask |= COMPARE_UNORDERED_FLAG;
          stack.set(object, other);
          var result = equalArrays(convert(object), convert(other), bitmask, customizer, equalFunc, stack);
          stack["delete"](object);
          return result;
        case symbolTag:
          if (symbolValueOf) {
            return symbolValueOf.call(object) == symbolValueOf.call(other);
          }
      }
      return false;
    }
    __name(equalByTag, "equalByTag");
    function equalObjects(object, other, bitmask, customizer, equalFunc, stack) {
      var isPartial = bitmask & COMPARE_PARTIAL_FLAG, objProps = getAllKeys(object), objLength = objProps.length, othProps = getAllKeys(other), othLength = othProps.length;
      if (objLength != othLength && !isPartial) {
        return false;
      }
      var index = objLength;
      while (index--) {
        var key = objProps[index];
        if (!(isPartial ? key in other : hasOwnProperty2.call(other, key))) {
          return false;
        }
      }
      var stacked = stack.get(object);
      if (stacked && stack.get(other)) {
        return stacked == other;
      }
      var result = true;
      stack.set(object, other);
      stack.set(other, object);
      var skipCtor = isPartial;
      while (++index < objLength) {
        key = objProps[index];
        var objValue = object[key], othValue = other[key];
        if (customizer) {
          var compared = isPartial ? customizer(othValue, objValue, key, other, object, stack) : customizer(objValue, othValue, key, object, other, stack);
        }
        if (!(compared === void 0 ? objValue === othValue || equalFunc(objValue, othValue, bitmask, customizer, stack) : compared)) {
          result = false;
          break;
        }
        skipCtor || (skipCtor = key == "constructor");
      }
      if (result && !skipCtor) {
        var objCtor = object.constructor, othCtor = other.constructor;
        if (objCtor != othCtor && ("constructor" in object && "constructor" in other) && !(typeof objCtor == "function" && objCtor instanceof objCtor && typeof othCtor == "function" && othCtor instanceof othCtor)) {
          result = false;
        }
      }
      stack["delete"](object);
      stack["delete"](other);
      return result;
    }
    __name(equalObjects, "equalObjects");
    function getAllKeys(object) {
      return baseGetAllKeys(object, keys2, getSymbols);
    }
    __name(getAllKeys, "getAllKeys");
    function getMapData(map, key) {
      var data = map.__data__;
      return isKeyable(key) ? data[typeof key == "string" ? "string" : "hash"] : data.map;
    }
    __name(getMapData, "getMapData");
    function getNative(object, key) {
      var value = getValue(object, key);
      return baseIsNative(value) ? value : void 0;
    }
    __name(getNative, "getNative");
    function getRawTag(value) {
      var isOwn = hasOwnProperty2.call(value, symToStringTag), tag = value[symToStringTag];
      try {
        value[symToStringTag] = void 0;
        var unmasked = true;
      } catch (e) {
      }
      var result = nativeObjectToString.call(value);
      if (unmasked) {
        if (isOwn) {
          value[symToStringTag] = tag;
        } else {
          delete value[symToStringTag];
        }
      }
      return result;
    }
    __name(getRawTag, "getRawTag");
    var getSymbols = !nativeGetSymbols ? stubArray : function(object) {
      if (object == null) {
        return [];
      }
      object = Object(object);
      return arrayFilter(nativeGetSymbols(object), function(symbol) {
        return propertyIsEnumerable2.call(object, symbol);
      });
    };
    var getTag = baseGetTag;
    if (DataView && getTag(new DataView(new ArrayBuffer(1))) != dataViewTag || Map2 && getTag(new Map2()) != mapTag || Promise2 && getTag(Promise2.resolve()) != promiseTag || Set2 && getTag(new Set2()) != setTag || WeakMap2 && getTag(new WeakMap2()) != weakMapTag) {
      getTag = /* @__PURE__ */ __name(function(value) {
        var result = baseGetTag(value), Ctor = result == objectTag ? value.constructor : void 0, ctorString = Ctor ? toSource(Ctor) : "";
        if (ctorString) {
          switch (ctorString) {
            case dataViewCtorString:
              return dataViewTag;
            case mapCtorString:
              return mapTag;
            case promiseCtorString:
              return promiseTag;
            case setCtorString:
              return setTag;
            case weakMapCtorString:
              return weakMapTag;
          }
        }
        return result;
      }, "getTag");
    }
    function isIndex(value, length) {
      length = length == null ? MAX_SAFE_INTEGER : length;
      return !!length && (typeof value == "number" || reIsUint.test(value)) && (value > -1 && value % 1 == 0 && value < length);
    }
    __name(isIndex, "isIndex");
    function isKeyable(value) {
      var type = typeof value;
      return type == "string" || type == "number" || type == "symbol" || type == "boolean" ? value !== "__proto__" : value === null;
    }
    __name(isKeyable, "isKeyable");
    function isMasked(func) {
      return !!maskSrcKey && maskSrcKey in func;
    }
    __name(isMasked, "isMasked");
    function isPrototype(value) {
      var Ctor = value && value.constructor, proto = typeof Ctor == "function" && Ctor.prototype || objectProto;
      return value === proto;
    }
    __name(isPrototype, "isPrototype");
    function objectToString2(value) {
      return nativeObjectToString.call(value);
    }
    __name(objectToString2, "objectToString");
    function toSource(func) {
      if (func != null) {
        try {
          return funcToString.call(func);
        } catch (e) {
        }
        try {
          return func + "";
        } catch (e) {
        }
      }
      return "";
    }
    __name(toSource, "toSource");
    function eq(value, other) {
      return value === other || value !== value && other !== other;
    }
    __name(eq, "eq");
    var isArguments = baseIsArguments(/* @__PURE__ */ (function() {
      return arguments;
    })()) ? baseIsArguments : function(value) {
      return isObjectLike(value) && hasOwnProperty2.call(value, "callee") && !propertyIsEnumerable2.call(value, "callee");
    };
    var isArray2 = Array.isArray;
    function isArrayLike2(value) {
      return value != null && isLength(value.length) && !isFunction3(value);
    }
    __name(isArrayLike2, "isArrayLike");
    var isBuffer2 = nativeIsBuffer || stubFalse;
    function isEqual(value, other) {
      return baseIsEqual(value, other);
    }
    __name(isEqual, "isEqual");
    function isFunction3(value) {
      if (!isObject3(value)) {
        return false;
      }
      var tag = baseGetTag(value);
      return tag == funcTag || tag == genTag || tag == asyncTag || tag == proxyTag;
    }
    __name(isFunction3, "isFunction");
    function isLength(value) {
      return typeof value == "number" && value > -1 && value % 1 == 0 && value <= MAX_SAFE_INTEGER;
    }
    __name(isLength, "isLength");
    function isObject3(value) {
      var type = typeof value;
      return value != null && (type == "object" || type == "function");
    }
    __name(isObject3, "isObject");
    function isObjectLike(value) {
      return value != null && typeof value == "object";
    }
    __name(isObjectLike, "isObjectLike");
    var isTypedArray2 = nodeIsTypedArray ? baseUnary(nodeIsTypedArray) : baseIsTypedArray;
    function keys2(object) {
      return isArrayLike2(object) ? arrayLikeKeys(object) : baseKeys(object);
    }
    __name(keys2, "keys");
    function stubArray() {
      return [];
    }
    __name(stubArray, "stubArray");
    function stubFalse() {
      return false;
    }
    __name(stubFalse, "stubFalse");
    module2.exports = isEqual;
  }
});

// node_modules/header-generator/node_modules/ow/dist/test.js
var require_test = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/test.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    var base_predicate_1 = require_base_predicate();
    function test2(value, label, predicate, idLabel = true) {
      predicate[base_predicate_1.testSymbol](value, test2, label, idLabel);
    }
    __name(test2, "test");
    exports2.default = test2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/utils/match-shape.js
var require_match_shape = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/utils/match-shape.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.exact = exports2.partial = void 0;
    var is_1 = require_dist();
    var test_1 = require_test();
    var base_predicate_1 = require_base_predicate();
    function partial2(object, shape, parent) {
      try {
        for (const key of Object.keys(shape)) {
          const label = parent ? `${parent}.${key}` : key;
          if ((0, base_predicate_1.isPredicate)(shape[key])) {
            (0, test_1.default)(object[key], label, shape[key]);
          } else if (is_1.default.plainObject(shape[key])) {
            const result = partial2(object[key], shape[key], label);
            if (result !== true) {
              return result;
            }
          }
        }
        return true;
      } catch (error) {
        return error.message;
      }
    }
    __name(partial2, "partial");
    exports2.partial = partial2;
    function exact2(object, shape, parent, isArray2) {
      try {
        const objectKeys = new Set(Object.keys(object));
        for (const key of Object.keys(shape)) {
          objectKeys.delete(key);
          const label = parent ? `${parent}.${key}` : key;
          if ((0, base_predicate_1.isPredicate)(shape[key])) {
            (0, test_1.default)(object[key], label, shape[key]);
          } else if (is_1.default.plainObject(shape[key])) {
            if (!Object.prototype.hasOwnProperty.call(object, key)) {
              return `Expected \`${label}\` to exist`;
            }
            const result = exact2(object[key], shape[key], label);
            if (result !== true) {
              return result;
            }
          }
        }
        if (objectKeys.size > 0) {
          const firstKey = [...objectKeys.keys()][0];
          const label = parent ? `${parent}.${firstKey}` : firstKey;
          return `Did not expect ${isArray2 ? "element" : "property"} \`${label}\` to exist, got \`${object[firstKey]}\``;
        }
        return true;
      } catch (error) {
        return error.message;
      }
    }
    __name(exact2, "exact");
    exports2.exact = exact2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/utils/of-type.js
var require_of_type = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/utils/of-type.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    var test_1 = require_test();
    exports2.default = (source, name, predicate) => {
      try {
        for (const item of source) {
          (0, test_1.default)(item, name, predicate, false);
        }
        return true;
      } catch (error) {
        return error.message;
      }
    };
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/array.js
var require_array = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/array.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.ArrayPredicate = void 0;
    var isEqual = require_lodash();
    var predicate_1 = require_predicate();
    var match_shape_1 = require_match_shape();
    var of_type_1 = require_of_type();
    var ArrayPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "ArrayPredicate");
      }
      /**
      @hidden
      */
      constructor(options) {
        super("array", options);
      }
      /**
          Test an array to have a specific length.
      
          @param length - The length of the array.
          */
      length(length) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have length \`${length}\`, got \`${value.length}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.length === length, "validator")
        });
      }
      /**
          Test an array to have a minimum length.
      
          @param length - The minimum length of the array.
          */
      minLength(length) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum length of \`${length}\`, got \`${value.length}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.length >= length, "validator"),
          negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum length of \`${length - 1}\`, got \`${value.length}\``, "negatedMessage")
        });
      }
      /**
          Test an array to have a maximum length.
      
          @param length - The maximum length of the array.
          */
      maxLength(length) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum length of \`${length}\`, got \`${value.length}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.length <= length, "validator"),
          negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum length of \`${length + 1}\`, got \`${value.length}\``, "negatedMessage")
        });
      }
      /**
          Test an array to start with a specific value. The value is tested by identity, not structure.
      
          @param searchElement - The value that should be the start of the array.
          */
      startsWith(searchElement) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to start with \`${searchElement}\`, got \`${value[0]}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value[0] === searchElement, "validator")
        });
      }
      /**
          Test an array to end with a specific value. The value is tested by identity, not structure.
      
          @param searchElement - The value that should be the end of the array.
          */
      endsWith(searchElement) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to end with \`${searchElement}\`, got \`${value[value.length - 1]}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value[value.length - 1] === searchElement, "validator")
        });
      }
      /**
          Test an array to include all the provided elements. The values are tested by identity, not structure.
      
          @param searchElements - The values that should be included in the array.
          */
      includes(...searchElements) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to include all elements of \`${JSON.stringify(searchElements)}\`, got \`${JSON.stringify(value)}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => searchElements.every((element) => value.includes(element)), "validator")
        });
      }
      /**
          Test an array to include any of the provided elements. The values are tested by identity, not structure.
      
          @param searchElements - The values that should be included in the array.
          */
      includesAny(...searchElements) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to include any element of \`${JSON.stringify(searchElements)}\`, got \`${JSON.stringify(value)}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => searchElements.some((element) => value.includes(element)), "validator")
        });
      }
      /**
      Test an array to be empty.
      */
      get empty() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be empty, got \`${JSON.stringify(value)}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.length === 0, "validator")
        });
      }
      /**
      Test an array to be not empty.
      */
      get nonEmpty() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to not be empty`, "message"),
          validator: /* @__PURE__ */ __name((value) => value.length > 0, "validator")
        });
      }
      /**
          Test an array to be deeply equal to the provided array.
      
          @param expected - Expected value to match.
          */
      deepEqual(expected) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be deeply equal to \`${JSON.stringify(expected)}\`, got \`${JSON.stringify(value)}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => isEqual(value, expected), "validator")
        });
      }
      /**
          Test all elements in the array to match to provided predicate.
      
          @param predicate - The predicate that should be applied against every individual item.
      
          @example
          ```
          ow(['a', 1], ow.array.ofType(ow.any(ow.string, ow.number)));
          ```
          */
      ofType(predicate) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, error) => `(${label}) ${error}`, "message"),
          validator: /* @__PURE__ */ __name((value) => (0, of_type_1.default)(value, "values", predicate), "validator")
        });
      }
      /**
          Test if the elements in the array exactly matches the elements placed at the same indices in the predicates array.
      
          @param predicates - Predicates to test the array against. Describes what the tested array should look like.
      
          @example
          ```
          ow(['1', 2], ow.array.exactShape([ow.string, ow.number]));
          ```
          */
      exactShape(predicates2) {
        const shape = predicates2;
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, message) => `${message.replace("Expected", "Expected element")} in ${label}`, "message"),
          validator: /* @__PURE__ */ __name((object) => (0, match_shape_1.exact)(object, shape, void 0, true), "validator")
        });
      }
    };
    exports2.ArrayPredicate = ArrayPredicate2;
  }
});

// node_modules/is-obj/index.js
var require_is_obj = __commonJS({
  "node_modules/is-obj/index.js"(exports2, module2) {
    "use strict";
    module2.exports = (value) => {
      const type = typeof value;
      return value !== null && (type === "object" || type === "function");
    };
  }
});

// node_modules/header-generator/node_modules/dot-prop/index.js
var require_dot_prop = __commonJS({
  "node_modules/header-generator/node_modules/dot-prop/index.js"(exports2, module2) {
    "use strict";
    var isObj = require_is_obj();
    var disallowedKeys2 = /* @__PURE__ */ new Set([
      "__proto__",
      "prototype",
      "constructor"
    ]);
    var isValidPath = /* @__PURE__ */ __name((pathSegments) => !pathSegments.some((segment) => disallowedKeys2.has(segment)), "isValidPath");
    function getPathSegments(path2) {
      const pathArray = path2.split(".");
      const parts = [];
      for (let i2 = 0; i2 < pathArray.length; i2++) {
        let p = pathArray[i2];
        while (p[p.length - 1] === "\\" && pathArray[i2 + 1] !== void 0) {
          p = p.slice(0, -1) + ".";
          p += pathArray[++i2];
        }
        parts.push(p);
      }
      if (!isValidPath(parts)) {
        return [];
      }
      return parts;
    }
    __name(getPathSegments, "getPathSegments");
    module2.exports = {
      get(object, path2, value) {
        if (!isObj(object) || typeof path2 !== "string") {
          return value === void 0 ? object : value;
        }
        const pathArray = getPathSegments(path2);
        if (pathArray.length === 0) {
          return;
        }
        for (let i2 = 0; i2 < pathArray.length; i2++) {
          object = object[pathArray[i2]];
          if (object === void 0 || object === null) {
            if (i2 !== pathArray.length - 1) {
              return value;
            }
            break;
          }
        }
        return object === void 0 ? value : object;
      },
      set(object, path2, value) {
        if (!isObj(object) || typeof path2 !== "string") {
          return object;
        }
        const root = object;
        const pathArray = getPathSegments(path2);
        for (let i2 = 0; i2 < pathArray.length; i2++) {
          const p = pathArray[i2];
          if (!isObj(object[p])) {
            object[p] = {};
          }
          if (i2 === pathArray.length - 1) {
            object[p] = value;
          }
          object = object[p];
        }
        return root;
      },
      delete(object, path2) {
        if (!isObj(object) || typeof path2 !== "string") {
          return false;
        }
        const pathArray = getPathSegments(path2);
        for (let i2 = 0; i2 < pathArray.length; i2++) {
          const p = pathArray[i2];
          if (i2 === pathArray.length - 1) {
            delete object[p];
            return true;
          }
          object = object[p];
          if (!isObj(object)) {
            return false;
          }
        }
      },
      has(object, path2) {
        if (!isObj(object) || typeof path2 !== "string") {
          return false;
        }
        const pathArray = getPathSegments(path2);
        if (pathArray.length === 0) {
          return false;
        }
        for (let i2 = 0; i2 < pathArray.length; i2++) {
          if (isObj(object)) {
            if (!(pathArray[i2] in object)) {
              return false;
            }
            object = object[pathArray[i2]];
          } else {
            return false;
          }
        }
        return true;
      }
    };
  }
});

// node_modules/header-generator/node_modules/ow/dist/utils/has-items.js
var require_has_items = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/utils/has-items.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.default = (source, items, maxValues = 5) => {
      const missingValues = [];
      for (const value of items) {
        if (source.has(value)) {
          continue;
        }
        missingValues.push(value);
        if (missingValues.length === maxValues) {
          return missingValues;
        }
      }
      return missingValues.length === 0 ? true : missingValues;
    };
  }
});

// node_modules/header-generator/node_modules/ow/dist/utils/of-type-deep.js
var require_of_type_deep = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/utils/of-type-deep.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    var is_1 = require_dist();
    var test_1 = require_test();
    var ofTypeDeep2 = /* @__PURE__ */ __name((object, predicate) => {
      if (!is_1.default.plainObject(object)) {
        (0, test_1.default)(object, "deep values", predicate, false);
        return true;
      }
      return Object.values(object).every((value) => ofTypeDeep2(value, predicate));
    }, "ofTypeDeep");
    exports2.default = (object, predicate) => {
      try {
        return ofTypeDeep2(object, predicate);
      } catch (error) {
        return error.message;
      }
    };
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/object.js
var require_object = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/object.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.ObjectPredicate = void 0;
    var is_1 = require_dist();
    var dotProp = require_dot_prop();
    var isEqual = require_lodash();
    var has_items_1 = require_has_items();
    var of_type_1 = require_of_type();
    var of_type_deep_1 = require_of_type_deep();
    var match_shape_1 = require_match_shape();
    var predicate_1 = require_predicate();
    var ObjectPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "ObjectPredicate");
      }
      /**
      @hidden
      */
      constructor(options) {
        super("object", options);
      }
      /**
      Test if an Object is a plain object.
      */
      get plain() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to be a plain object`, "message"),
          validator: /* @__PURE__ */ __name((object) => is_1.default.plainObject(object), "validator")
        });
      }
      /**
      Test an object to be empty.
      */
      get empty() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((object, label) => `Expected ${label} to be empty, got \`${JSON.stringify(object)}\``, "message"),
          validator: /* @__PURE__ */ __name((object) => Object.keys(object).length === 0, "validator")
        });
      }
      /**
      Test an object to be not empty.
      */
      get nonEmpty() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to not be empty`, "message"),
          validator: /* @__PURE__ */ __name((object) => Object.keys(object).length > 0, "validator")
        });
      }
      /**
          Test all the values in the object to match the provided predicate.
      
          @param predicate - The predicate that should be applied against every value in the object.
          */
      valuesOfType(predicate) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, error) => `(${label}) ${error}`, "message"),
          validator: /* @__PURE__ */ __name((object) => (0, of_type_1.default)(Object.values(object), "values", predicate), "validator")
        });
      }
      /**
          Test all the values in the object deeply to match the provided predicate.
      
          @param predicate - The predicate that should be applied against every value in the object.
          */
      deepValuesOfType(predicate) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, error) => `(${label}) ${error}`, "message"),
          validator: /* @__PURE__ */ __name((object) => (0, of_type_deep_1.default)(object, predicate), "validator")
        });
      }
      /**
          Test an object to be deeply equal to the provided object.
      
          @param expected - Expected object to match.
          */
      deepEqual(expected) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((object, label) => `Expected ${label} to be deeply equal to \`${JSON.stringify(expected)}\`, got \`${JSON.stringify(object)}\``, "message"),
          validator: /* @__PURE__ */ __name((object) => isEqual(object, expected), "validator")
        });
      }
      /**
          Test an object to be of a specific instance type.
      
          @param instance - The expected instance type of the object.
          */
      instanceOf(instance) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((object, label) => {
            var _a;
            let { name } = (_a = object === null || object === void 0 ? void 0 : object.constructor) !== null && _a !== void 0 ? _a : {};
            if (!name || name === "Object") {
              name = JSON.stringify(object);
            }
            return `Expected ${label} \`${name}\` to be of type \`${instance.name}\``;
          }, "message"),
          validator: /* @__PURE__ */ __name((object) => object instanceof instance, "validator")
        });
      }
      /**
          Test an object to include all the provided keys. You can use [dot-notation](https://github.com/sindresorhus/dot-prop) in a key to access nested properties.
      
          @param keys - The keys that should be present in the object.
          */
      hasKeys(...keys2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, missingKeys) => `Expected ${label} to have keys \`${JSON.stringify(missingKeys)}\``, "message"),
          validator: /* @__PURE__ */ __name((object) => (0, has_items_1.default)({
            has: /* @__PURE__ */ __name((item) => dotProp.has(object, item), "has")
          }, keys2), "validator")
        });
      }
      /**
          Test an object to include any of the provided keys. You can use [dot-notation](https://github.com/sindresorhus/dot-prop) in a key to access nested properties.
      
          @param keys - The keys that could be a key in the object.
          */
      hasAnyKeys(...keys2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to have any key of \`${JSON.stringify(keys2)}\``, "message"),
          validator: /* @__PURE__ */ __name((object) => keys2.some((key) => dotProp.has(object, key)), "validator")
        });
      }
      /**
          Test an object to match the `shape` partially. This means that it ignores unexpected properties. The shape comparison is deep.
      
          The shape is an object which describes how the tested object should look like. The keys are the same as the source object and the values are predicates.
      
          @param shape - Shape to test the object against.
      
          @example
          ```
          import ow from 'ow';
      
          const object = {
              unicorn: '🦄',
              rainbow: '🌈'
          };
      
          ow(object, ow.object.partialShape({
              unicorn: ow.string
          }));
          ```
          */
      partialShape(shape) {
        return this.addValidator({
          // TODO: Improve this when message handling becomes smarter
          message: /* @__PURE__ */ __name((_, label, message) => `${message.replace("Expected", "Expected property")} in ${label}`, "message"),
          validator: /* @__PURE__ */ __name((object) => (0, match_shape_1.partial)(object, shape), "validator")
        });
      }
      /**
          Test an object to match the `shape` exactly. This means that will fail if it comes across unexpected properties. The shape comparison is deep.
      
          The shape is an object which describes how the tested object should look like. The keys are the same as the source object and the values are predicates.
      
          @param shape - Shape to test the object against.
      
          @example
          ```
          import ow from 'ow';
      
          ow({unicorn: '🦄'}, ow.object.exactShape({
              unicorn: ow.string
          }));
          ```
          */
      exactShape(shape) {
        return this.addValidator({
          // TODO: Improve this when message handling becomes smarter
          message: /* @__PURE__ */ __name((_, label, message) => `${message.replace("Expected", "Expected property")} in ${label}`, "message"),
          validator: /* @__PURE__ */ __name((object) => (0, match_shape_1.exact)(object, shape), "validator")
        });
      }
    };
    exports2.ObjectPredicate = ObjectPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/date.js
var require_date = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/date.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.DatePredicate = void 0;
    var predicate_1 = require_predicate();
    var DatePredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "DatePredicate");
      }
      /**
      @hidden
      */
      constructor(options) {
        super("date", options);
      }
      /**
          Test a date to be before another date.
      
          @param date - Maximum value.
          */
      before(date) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} ${value.toISOString()} to be before ${date.toISOString()}`, "message"),
          validator: /* @__PURE__ */ __name((value) => value.getTime() < date.getTime(), "validator")
        });
      }
      /**
          Test a date to be before another date.
      
          @param date - Minimum value.
          */
      after(date) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} ${value.toISOString()} to be after ${date.toISOString()}`, "message"),
          validator: /* @__PURE__ */ __name((value) => value.getTime() > date.getTime(), "validator")
        });
      }
    };
    exports2.DatePredicate = DatePredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/error.js
var require_error = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/error.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.ErrorPredicate = void 0;
    var predicate_1 = require_predicate();
    var ErrorPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "ErrorPredicate");
      }
      /**
      @hidden
      */
      constructor(options) {
        super("error", options);
      }
      /**
          Test an error to have a specific name.
      
          @param expected - Expected name of the Error.
          */
      name(expected) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((error, label) => `Expected ${label} to have name \`${expected}\`, got \`${error.name}\``, "message"),
          validator: /* @__PURE__ */ __name((error) => error.name === expected, "validator")
        });
      }
      /**
          Test an error to have a specific message.
      
          @param expected - Expected message of the Error.
          */
      message(expected) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((error, label) => `Expected ${label} message to be \`${expected}\`, got \`${error.message}\``, "message"),
          validator: /* @__PURE__ */ __name((error) => error.message === expected, "validator")
        });
      }
      /**
          Test the error message to include a specific message.
      
          @param message - Message that should be included in the error.
          */
      messageIncludes(message) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((error, label) => `Expected ${label} message to include \`${message}\`, got \`${error.message}\``, "message"),
          validator: /* @__PURE__ */ __name((error) => error.message.includes(message), "validator")
        });
      }
      /**
          Test the error object to have specific keys.
      
          @param keys - One or more keys which should be part of the error object.
          */
      hasKeys(...keys2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label) => `Expected ${label} message to have keys \`${keys2.join("`, `")}\``, "message"),
          validator: /* @__PURE__ */ __name((error) => keys2.every((key) => Object.prototype.hasOwnProperty.call(error, key)), "validator")
        });
      }
      /**
          Test an error to be of a specific instance type.
      
          @param instance - The expected instance type of the error.
          */
      instanceOf(instance) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((error, label) => `Expected ${label} \`${error.name}\` to be of type \`${instance.name}\``, "message"),
          validator: /* @__PURE__ */ __name((error) => error instanceof instance, "validator")
        });
      }
      /**
      Test an Error to be a TypeError.
      */
      get typeError() {
        return this.instanceOf(TypeError);
      }
      /**
      Test an Error to be an EvalError.
      */
      get evalError() {
        return this.instanceOf(EvalError);
      }
      /**
      Test an Error to be a RangeError.
      */
      get rangeError() {
        return this.instanceOf(RangeError);
      }
      /**
      Test an Error to be a ReferenceError.
      */
      get referenceError() {
        return this.instanceOf(ReferenceError);
      }
      /**
      Test an Error to be a SyntaxError.
      */
      get syntaxError() {
        return this.instanceOf(SyntaxError);
      }
      /**
      Test an Error to be a URIError.
      */
      get uriError() {
        return this.instanceOf(URIError);
      }
    };
    exports2.ErrorPredicate = ErrorPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/map.js
var require_map = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/map.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.MapPredicate = void 0;
    var isEqual = require_lodash();
    var has_items_1 = require_has_items();
    var of_type_1 = require_of_type();
    var predicate_1 = require_predicate();
    var MapPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "MapPredicate");
      }
      /**
      @hidden
      */
      constructor(options) {
        super("Map", options);
      }
      /**
          Test a Map to have a specific size.
      
          @param size - The size of the Map.
          */
      size(size) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((map, label) => `Expected ${label} to have size \`${size}\`, got \`${map.size}\``, "message"),
          validator: /* @__PURE__ */ __name((map) => map.size === size, "validator")
        });
      }
      /**
          Test an Map to have a minimum size.
      
          @param size - The minimum size of the Map.
          */
      minSize(size) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((map, label) => `Expected ${label} to have a minimum size of \`${size}\`, got \`${map.size}\``, "message"),
          validator: /* @__PURE__ */ __name((map) => map.size >= size, "validator"),
          negatedMessage: /* @__PURE__ */ __name((map, label) => `Expected ${label} to have a maximum size of \`${size - 1}\`, got \`${map.size}\``, "negatedMessage")
        });
      }
      /**
          Test an Map to have a maximum size.
      
          @param size - The maximum size of the Map.
          */
      maxSize(size) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((map, label) => `Expected ${label} to have a maximum size of \`${size}\`, got \`${map.size}\``, "message"),
          validator: /* @__PURE__ */ __name((map) => map.size <= size, "validator"),
          negatedMessage: /* @__PURE__ */ __name((map, label) => `Expected ${label} to have a minimum size of \`${size + 1}\`, got \`${map.size}\``, "negatedMessage")
        });
      }
      /**
          Test a Map to include all the provided keys. The keys are tested by identity, not structure.
      
          @param keys - The keys that should be a key in the Map.
          */
      hasKeys(...keys2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, missingKeys) => `Expected ${label} to have keys \`${JSON.stringify(missingKeys)}\``, "message"),
          validator: /* @__PURE__ */ __name((map) => (0, has_items_1.default)(map, keys2), "validator")
        });
      }
      /**
          Test a Map to include any of the provided keys. The keys are tested by identity, not structure.
      
          @param keys - The keys that could be a key in the Map.
          */
      hasAnyKeys(...keys2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to have any key of \`${JSON.stringify(keys2)}\``, "message"),
          validator: /* @__PURE__ */ __name((map) => keys2.some((key) => map.has(key)), "validator")
        });
      }
      /**
          Test a Map to include all the provided values. The values are tested by identity, not structure.
      
          @param values - The values that should be a value in the Map.
          */
      hasValues(...values) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, missingValues) => `Expected ${label} to have values \`${JSON.stringify(missingValues)}\``, "message"),
          validator: /* @__PURE__ */ __name((map) => (0, has_items_1.default)(new Set(map.values()), values), "validator")
        });
      }
      /**
          Test a Map to include any of the provided values. The values are tested by identity, not structure.
      
          @param values - The values that could be a value in the Map.
          */
      hasAnyValues(...values) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to have any value of \`${JSON.stringify(values)}\``, "message"),
          validator: /* @__PURE__ */ __name((map) => {
            const valueSet = new Set(map.values());
            return values.some((key) => valueSet.has(key));
          }, "validator")
        });
      }
      /**
          Test all the keys in the Map to match the provided predicate.
      
          @param predicate - The predicate that should be applied against every key in the Map.
          */
      keysOfType(predicate) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, error) => `(${label}) ${error}`, "message"),
          validator: /* @__PURE__ */ __name((map) => (0, of_type_1.default)(map.keys(), "keys", predicate), "validator")
        });
      }
      /**
          Test all the values in the Map to match the provided predicate.
      
          @param predicate - The predicate that should be applied against every value in the Map.
          */
      valuesOfType(predicate) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, error) => `(${label}) ${error}`, "message"),
          validator: /* @__PURE__ */ __name((map) => (0, of_type_1.default)(map.values(), "values", predicate), "validator")
        });
      }
      /**
      Test a Map to be empty.
      */
      get empty() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((map, label) => `Expected ${label} to be empty, got \`${JSON.stringify([...map])}\``, "message"),
          validator: /* @__PURE__ */ __name((map) => map.size === 0, "validator")
        });
      }
      /**
      Test a Map to be not empty.
      */
      get nonEmpty() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to not be empty`, "message"),
          validator: /* @__PURE__ */ __name((map) => map.size > 0, "validator")
        });
      }
      /**
          Test a Map to be deeply equal to the provided Map.
      
          @param expected - Expected Map to match.
          */
      deepEqual(expected) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((map, label) => `Expected ${label} to be deeply equal to \`${JSON.stringify([...expected])}\`, got \`${JSON.stringify([...map])}\``, "message"),
          validator: /* @__PURE__ */ __name((map) => isEqual(map, expected), "validator")
        });
      }
    };
    exports2.MapPredicate = MapPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/weak-map.js
var require_weak_map = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/weak-map.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.WeakMapPredicate = void 0;
    var has_items_1 = require_has_items();
    var predicate_1 = require_predicate();
    var WeakMapPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "WeakMapPredicate");
      }
      /**
      @hidden
      */
      constructor(options) {
        super("WeakMap", options);
      }
      /**
          Test a WeakMap to include all the provided keys. The keys are tested by identity, not structure.
      
          @param keys - The keys that should be a key in the WeakMap.
          */
      hasKeys(...keys2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, missingKeys) => `Expected ${label} to have keys \`${JSON.stringify(missingKeys)}\``, "message"),
          validator: /* @__PURE__ */ __name((map) => (0, has_items_1.default)(map, keys2), "validator")
        });
      }
      /**
          Test a WeakMap to include any of the provided keys. The keys are tested by identity, not structure.
      
          @param keys - The keys that could be a key in the WeakMap.
          */
      hasAnyKeys(...keys2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to have any key of \`${JSON.stringify(keys2)}\``, "message"),
          validator: /* @__PURE__ */ __name((map) => keys2.some((key) => map.has(key)), "validator")
        });
      }
    };
    exports2.WeakMapPredicate = WeakMapPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/set.js
var require_set = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/set.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.SetPredicate = void 0;
    var isEqual = require_lodash();
    var has_items_1 = require_has_items();
    var of_type_1 = require_of_type();
    var predicate_1 = require_predicate();
    var SetPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "SetPredicate");
      }
      /**
      @hidden
      */
      constructor(options) {
        super("Set", options);
      }
      /**
          Test a Set to have a specific size.
      
          @param size - The size of the Set.
          */
      size(size) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((set, label) => `Expected ${label} to have size \`${size}\`, got \`${set.size}\``, "message"),
          validator: /* @__PURE__ */ __name((set) => set.size === size, "validator")
        });
      }
      /**
          Test a Set to have a minimum size.
      
          @param size - The minimum size of the Set.
          */
      minSize(size) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((set, label) => `Expected ${label} to have a minimum size of \`${size}\`, got \`${set.size}\``, "message"),
          validator: /* @__PURE__ */ __name((set) => set.size >= size, "validator"),
          negatedMessage: /* @__PURE__ */ __name((set, label) => `Expected ${label} to have a maximum size of \`${size - 1}\`, got \`${set.size}\``, "negatedMessage")
        });
      }
      /**
          Test a Set to have a maximum size.
      
          @param size - The maximum size of the Set.
          */
      maxSize(size) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((set, label) => `Expected ${label} to have a maximum size of \`${size}\`, got \`${set.size}\``, "message"),
          validator: /* @__PURE__ */ __name((set) => set.size <= size, "validator"),
          negatedMessage: /* @__PURE__ */ __name((set, label) => `Expected ${label} to have a minimum size of \`${size + 1}\`, got \`${set.size}\``, "negatedMessage")
        });
      }
      /**
          Test a Set to include all the provided items. The items are tested by identity, not structure.
      
          @param items - The items that should be a item in the Set.
          */
      has(...items) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, missingItems) => `Expected ${label} to have items \`${JSON.stringify(missingItems)}\``, "message"),
          validator: /* @__PURE__ */ __name((set) => (0, has_items_1.default)(set, items), "validator")
        });
      }
      /**
          Test a Set to include any of the provided items. The items are tested by identity, not structure.
      
          @param items - The items that could be a item in the Set.
          */
      hasAny(...items) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to have any item of \`${JSON.stringify(items)}\``, "message"),
          validator: /* @__PURE__ */ __name((set) => items.some((item) => set.has(item)), "validator")
        });
      }
      /**
          Test all the items in the Set to match the provided predicate.
      
          @param predicate - The predicate that should be applied against every item in the Set.
          */
      ofType(predicate) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, error) => `(${label}) ${error}`, "message"),
          validator: /* @__PURE__ */ __name((set) => (0, of_type_1.default)(set, "values", predicate), "validator")
        });
      }
      /**
      Test a Set to be empty.
      */
      get empty() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((set, label) => `Expected ${label} to be empty, got \`${JSON.stringify([...set])}\``, "message"),
          validator: /* @__PURE__ */ __name((set) => set.size === 0, "validator")
        });
      }
      /**
      Test a Set to be not empty.
      */
      get nonEmpty() {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to not be empty`, "message"),
          validator: /* @__PURE__ */ __name((set) => set.size > 0, "validator")
        });
      }
      /**
          Test a Set to be deeply equal to the provided Set.
      
          @param expected - Expected Set to match.
          */
      deepEqual(expected) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((set, label) => `Expected ${label} to be deeply equal to \`${JSON.stringify([...expected])}\`, got \`${JSON.stringify([...set])}\``, "message"),
          validator: /* @__PURE__ */ __name((set) => isEqual(set, expected), "validator")
        });
      }
    };
    exports2.SetPredicate = SetPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/weak-set.js
var require_weak_set = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/weak-set.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.WeakSetPredicate = void 0;
    var has_items_1 = require_has_items();
    var predicate_1 = require_predicate();
    var WeakSetPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "WeakSetPredicate");
      }
      /**
      @hidden
      */
      constructor(options) {
        super("WeakSet", options);
      }
      /**
          Test a WeakSet to include all the provided items. The items are tested by identity, not structure.
      
          @param items - The items that should be a item in the WeakSet.
          */
      has(...items) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label, missingItems) => `Expected ${label} to have items \`${JSON.stringify(missingItems)}\``, "message"),
          validator: /* @__PURE__ */ __name((set) => (0, has_items_1.default)(set, items), "validator")
        });
      }
      /**
          Test a WeakSet to include any of the provided items. The items are tested by identity, not structure.
      
          @param items - The items that could be a item in the WeakSet.
          */
      hasAny(...items) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to have any item of \`${JSON.stringify(items)}\``, "message"),
          validator: /* @__PURE__ */ __name((set) => items.some((item) => set.has(item)), "validator")
        });
      }
    };
    exports2.WeakSetPredicate = WeakSetPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/typed-array.js
var require_typed_array = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/typed-array.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.TypedArrayPredicate = void 0;
    var predicate_1 = require_predicate();
    var TypedArrayPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "TypedArrayPredicate");
      }
      /**
          Test a typed array to have a specific byte length.
      
          @param byteLength - The byte length of the typed array.
          */
      byteLength(byteLength2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.byteLength === byteLength2, "validator")
        });
      }
      /**
          Test a typed array to have a minimum byte length.
      
          @param byteLength - The minimum byte length of the typed array.
          */
      minByteLength(byteLength2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.byteLength >= byteLength2, "validator"),
          negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum byte length of \`${byteLength2 - 1}\`, got \`${value.byteLength}\``, "negatedMessage")
        });
      }
      /**
          Test a typed array to have a minimum byte length.
      
          @param length - The minimum byte length of the typed array.
          */
      maxByteLength(byteLength2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.byteLength <= byteLength2, "validator"),
          negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum byte length of \`${byteLength2 + 1}\`, got \`${value.byteLength}\``, "negatedMessage")
        });
      }
      /**
          Test a typed array to have a specific length.
      
          @param length - The length of the typed array.
          */
      length(length) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have length \`${length}\`, got \`${value.length}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.length === length, "validator")
        });
      }
      /**
          Test a typed array to have a minimum length.
      
          @param length - The minimum length of the typed array.
          */
      minLength(length) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum length of \`${length}\`, got \`${value.length}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.length >= length, "validator"),
          negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum length of \`${length - 1}\`, got \`${value.length}\``, "negatedMessage")
        });
      }
      /**
          Test a typed array to have a maximum length.
      
          @param length - The maximum length of the typed array.
          */
      maxLength(length) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum length of \`${length}\`, got \`${value.length}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.length <= length, "validator"),
          negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum length of \`${length + 1}\`, got \`${value.length}\``, "negatedMessage")
        });
      }
    };
    exports2.TypedArrayPredicate = TypedArrayPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/array-buffer.js
var require_array_buffer = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/array-buffer.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.ArrayBufferPredicate = void 0;
    var predicate_1 = require_predicate();
    var ArrayBufferPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "ArrayBufferPredicate");
      }
      /**
          Test an array buffer to have a specific byte length.
      
          @param byteLength - The byte length of the array buffer.
          */
      byteLength(byteLength2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.byteLength === byteLength2, "validator")
        });
      }
      /**
          Test an array buffer to have a minimum byte length.
      
          @param byteLength - The minimum byte length of the array buffer.
          */
      minByteLength(byteLength2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.byteLength >= byteLength2, "validator"),
          negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum byte length of \`${byteLength2 - 1}\`, got \`${value.byteLength}\``, "negatedMessage")
        });
      }
      /**
          Test an array buffer to have a minimum byte length.
      
          @param length - The minimum byte length of the array buffer.
          */
      maxByteLength(byteLength2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.byteLength <= byteLength2, "validator"),
          negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum byte length of \`${byteLength2 + 1}\`, got \`${value.byteLength}\``, "negatedMessage")
        });
      }
    };
    exports2.ArrayBufferPredicate = ArrayBufferPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/data-view.js
var require_data_view = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/data-view.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.DataViewPredicate = void 0;
    var predicate_1 = require_predicate();
    var DataViewPredicate2 = class extends predicate_1.Predicate {
      static {
        __name(this, "DataViewPredicate");
      }
      /**
      @hidden
      */
      constructor(options) {
        super("DataView", options);
      }
      /**
          Test a DataView to have a specific byte length.
      
          @param byteLength - The byte length of the DataView.
          */
      byteLength(byteLength2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.byteLength === byteLength2, "validator")
        });
      }
      /**
          Test a DataView to have a minimum byte length.
      
          @param byteLength - The minimum byte length of the DataView.
          */
      minByteLength(byteLength2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.byteLength >= byteLength2, "validator"),
          negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum byte length of \`${byteLength2 - 1}\`, got \`${value.byteLength}\``, "negatedMessage")
        });
      }
      /**
          Test a DataView to have a minimum byte length.
      
          @param length - The minimum byte length of the DataView.
          */
      maxByteLength(byteLength2) {
        return this.addValidator({
          message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
          validator: /* @__PURE__ */ __name((value) => value.byteLength <= byteLength2, "validator"),
          negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum byte length of \`${byteLength2 + 1}\`, got \`${value.byteLength}\``, "negatedMessage")
        });
      }
    };
    exports2.DataViewPredicate = DataViewPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates/any.js
var require_any = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates/any.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.AnyPredicate = void 0;
    var argument_error_1 = require_argument_error();
    var base_predicate_1 = require_base_predicate();
    var generate_argument_error_message_1 = require_generate_argument_error_message();
    var AnyPredicate2 = class {
      static {
        __name(this, "AnyPredicate");
      }
      constructor(predicates2, options = {}) {
        Object.defineProperty(this, "predicates", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: predicates2
        });
        Object.defineProperty(this, "options", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: options
        });
      }
      [base_predicate_1.testSymbol](value, main, label, idLabel) {
        const errors = /* @__PURE__ */ new Map();
        for (const predicate of this.predicates) {
          try {
            main(value, label, predicate, idLabel);
            return;
          } catch (error) {
            if (value === void 0 && this.options.optional === true) {
              return;
            }
            if (error instanceof argument_error_1.ArgumentError) {
              for (const [key, value2] of error.validationErrors.entries()) {
                const alreadyPresent = errors.get(key);
                errors.set(key, /* @__PURE__ */ new Set([...alreadyPresent !== null && alreadyPresent !== void 0 ? alreadyPresent : [], ...value2]));
              }
            }
          }
        }
        if (errors.size > 0) {
          const message = (0, generate_argument_error_message_1.generateArgumentErrorMessage)(errors, true);
          throw new argument_error_1.ArgumentError(`Any predicate failed with the following errors:
${message}`, main, errors);
        }
      }
    };
    exports2.AnyPredicate = AnyPredicate2;
  }
});

// node_modules/header-generator/node_modules/ow/dist/predicates.js
var require_predicates = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/predicates.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.AnyPredicate = exports2.DataViewPredicate = exports2.ArrayBufferPredicate = exports2.TypedArrayPredicate = exports2.WeakSetPredicate = exports2.SetPredicate = exports2.WeakMapPredicate = exports2.MapPredicate = exports2.ErrorPredicate = exports2.DatePredicate = exports2.ObjectPredicate = exports2.ArrayPredicate = exports2.BooleanPredicate = exports2.BigIntPredicate = exports2.NumberPredicate = exports2.StringPredicate = void 0;
    var string_1 = require_string();
    Object.defineProperty(exports2, "StringPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return string_1.StringPredicate;
    }, "get") });
    var number_1 = require_number();
    Object.defineProperty(exports2, "NumberPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return number_1.NumberPredicate;
    }, "get") });
    var bigint_1 = require_bigint();
    Object.defineProperty(exports2, "BigIntPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return bigint_1.BigIntPredicate;
    }, "get") });
    var boolean_1 = require_boolean();
    Object.defineProperty(exports2, "BooleanPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return boolean_1.BooleanPredicate;
    }, "get") });
    var predicate_1 = require_predicate();
    var array_1 = require_array();
    Object.defineProperty(exports2, "ArrayPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return array_1.ArrayPredicate;
    }, "get") });
    var object_1 = require_object();
    Object.defineProperty(exports2, "ObjectPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return object_1.ObjectPredicate;
    }, "get") });
    var date_1 = require_date();
    Object.defineProperty(exports2, "DatePredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return date_1.DatePredicate;
    }, "get") });
    var error_1 = require_error();
    Object.defineProperty(exports2, "ErrorPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return error_1.ErrorPredicate;
    }, "get") });
    var map_1 = require_map();
    Object.defineProperty(exports2, "MapPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return map_1.MapPredicate;
    }, "get") });
    var weak_map_1 = require_weak_map();
    Object.defineProperty(exports2, "WeakMapPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return weak_map_1.WeakMapPredicate;
    }, "get") });
    var set_1 = require_set();
    Object.defineProperty(exports2, "SetPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return set_1.SetPredicate;
    }, "get") });
    var weak_set_1 = require_weak_set();
    Object.defineProperty(exports2, "WeakSetPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return weak_set_1.WeakSetPredicate;
    }, "get") });
    var typed_array_1 = require_typed_array();
    Object.defineProperty(exports2, "TypedArrayPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return typed_array_1.TypedArrayPredicate;
    }, "get") });
    var array_buffer_1 = require_array_buffer();
    Object.defineProperty(exports2, "ArrayBufferPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return array_buffer_1.ArrayBufferPredicate;
    }, "get") });
    var data_view_1 = require_data_view();
    Object.defineProperty(exports2, "DataViewPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return data_view_1.DataViewPredicate;
    }, "get") });
    var any_1 = require_any();
    Object.defineProperty(exports2, "AnyPredicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return any_1.AnyPredicate;
    }, "get") });
    exports2.default = (object, options) => {
      Object.defineProperties(object, {
        string: {
          get: /* @__PURE__ */ __name(() => new string_1.StringPredicate(options), "get")
        },
        number: {
          get: /* @__PURE__ */ __name(() => new number_1.NumberPredicate(options), "get")
        },
        bigint: {
          get: /* @__PURE__ */ __name(() => new bigint_1.BigIntPredicate(options), "get")
        },
        boolean: {
          get: /* @__PURE__ */ __name(() => new boolean_1.BooleanPredicate(options), "get")
        },
        undefined: {
          get: /* @__PURE__ */ __name(() => new predicate_1.Predicate("undefined", options), "get")
        },
        null: {
          get: /* @__PURE__ */ __name(() => new predicate_1.Predicate("null", options), "get")
        },
        nullOrUndefined: {
          get: /* @__PURE__ */ __name(() => new predicate_1.Predicate("nullOrUndefined", options), "get")
        },
        nan: {
          get: /* @__PURE__ */ __name(() => new predicate_1.Predicate("nan", options), "get")
        },
        symbol: {
          get: /* @__PURE__ */ __name(() => new predicate_1.Predicate("symbol", options), "get")
        },
        array: {
          get: /* @__PURE__ */ __name(() => new array_1.ArrayPredicate(options), "get")
        },
        object: {
          get: /* @__PURE__ */ __name(() => new object_1.ObjectPredicate(options), "get")
        },
        date: {
          get: /* @__PURE__ */ __name(() => new date_1.DatePredicate(options), "get")
        },
        error: {
          get: /* @__PURE__ */ __name(() => new error_1.ErrorPredicate(options), "get")
        },
        map: {
          get: /* @__PURE__ */ __name(() => new map_1.MapPredicate(options), "get")
        },
        weakMap: {
          get: /* @__PURE__ */ __name(() => new weak_map_1.WeakMapPredicate(options), "get")
        },
        set: {
          get: /* @__PURE__ */ __name(() => new set_1.SetPredicate(options), "get")
        },
        weakSet: {
          get: /* @__PURE__ */ __name(() => new weak_set_1.WeakSetPredicate(options), "get")
        },
        function: {
          get: /* @__PURE__ */ __name(() => new predicate_1.Predicate("Function", options), "get")
        },
        buffer: {
          get: /* @__PURE__ */ __name(() => new predicate_1.Predicate("Buffer", options), "get")
        },
        regExp: {
          get: /* @__PURE__ */ __name(() => new predicate_1.Predicate("RegExp", options), "get")
        },
        promise: {
          get: /* @__PURE__ */ __name(() => new predicate_1.Predicate("Promise", options), "get")
        },
        typedArray: {
          get: /* @__PURE__ */ __name(() => new typed_array_1.TypedArrayPredicate("TypedArray", options), "get")
        },
        int8Array: {
          get: /* @__PURE__ */ __name(() => new typed_array_1.TypedArrayPredicate("Int8Array", options), "get")
        },
        uint8Array: {
          get: /* @__PURE__ */ __name(() => new typed_array_1.TypedArrayPredicate("Uint8Array", options), "get")
        },
        uint8ClampedArray: {
          get: /* @__PURE__ */ __name(() => new typed_array_1.TypedArrayPredicate("Uint8ClampedArray", options), "get")
        },
        int16Array: {
          get: /* @__PURE__ */ __name(() => new typed_array_1.TypedArrayPredicate("Int16Array", options), "get")
        },
        uint16Array: {
          get: /* @__PURE__ */ __name(() => new typed_array_1.TypedArrayPredicate("Uint16Array", options), "get")
        },
        int32Array: {
          get: /* @__PURE__ */ __name(() => new typed_array_1.TypedArrayPredicate("Int32Array", options), "get")
        },
        uint32Array: {
          get: /* @__PURE__ */ __name(() => new typed_array_1.TypedArrayPredicate("Uint32Array", options), "get")
        },
        float32Array: {
          get: /* @__PURE__ */ __name(() => new typed_array_1.TypedArrayPredicate("Float32Array", options), "get")
        },
        float64Array: {
          get: /* @__PURE__ */ __name(() => new typed_array_1.TypedArrayPredicate("Float64Array", options), "get")
        },
        arrayBuffer: {
          get: /* @__PURE__ */ __name(() => new array_buffer_1.ArrayBufferPredicate("ArrayBuffer", options), "get")
        },
        sharedArrayBuffer: {
          get: /* @__PURE__ */ __name(() => new array_buffer_1.ArrayBufferPredicate("SharedArrayBuffer", options), "get")
        },
        dataView: {
          get: /* @__PURE__ */ __name(() => new data_view_1.DataViewPredicate(options), "get")
        },
        iterable: {
          get: /* @__PURE__ */ __name(() => new predicate_1.Predicate("Iterable", options), "get")
        },
        any: {
          value: /* @__PURE__ */ __name((...predicates2) => new any_1.AnyPredicate(predicates2, options), "value")
        }
      });
      return object;
    };
  }
});

// node_modules/header-generator/node_modules/ow/dist/modifiers.js
var require_modifiers = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/modifiers.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    var predicates_1 = require_predicates();
    exports2.default = (object) => {
      Object.defineProperties(object, {
        optional: {
          get: /* @__PURE__ */ __name(() => (0, predicates_1.default)({}, { optional: true }), "get")
        }
      });
      return object;
    };
  }
});

// node_modules/header-generator/node_modules/ow/dist/index.js
var require_dist2 = __commonJS({
  "node_modules/header-generator/node_modules/ow/dist/index.js"(exports2) {
    "use strict";
    var __createBinding2 = exports2 && exports2.__createBinding || (Object.create ? (function(o2, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: /* @__PURE__ */ __name(function() {
          return m[k];
        }, "get") };
      }
      Object.defineProperty(o2, k2, desc);
    }) : (function(o2, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o2[k2] = m[k];
    }));
    var __exportStar2 = exports2 && exports2.__exportStar || function(m, exports3) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports3, p)) __createBinding2(exports3, m, p);
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.ArgumentError = exports2.Predicate = void 0;
    var callsites_1 = require_callsites();
    var infer_label_1 = require_infer_label();
    var predicate_1 = require_predicate();
    Object.defineProperty(exports2, "Predicate", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return predicate_1.Predicate;
    }, "get") });
    var base_predicate_1 = require_base_predicate();
    var modifiers_1 = require_modifiers();
    var predicates_1 = require_predicates();
    var test_1 = require_test();
    var ow2 = /* @__PURE__ */ __name((value, labelOrPredicate, predicate) => {
      if (!(0, base_predicate_1.isPredicate)(labelOrPredicate) && typeof labelOrPredicate !== "string") {
        throw new TypeError(`Expected second argument to be a predicate or a string, got \`${typeof labelOrPredicate}\``);
      }
      if ((0, base_predicate_1.isPredicate)(labelOrPredicate)) {
        const stackFrames = (0, callsites_1.default)();
        (0, test_1.default)(value, () => (0, infer_label_1.inferLabel)(stackFrames), labelOrPredicate);
        return;
      }
      (0, test_1.default)(value, labelOrPredicate, predicate);
    }, "ow");
    Object.defineProperties(ow2, {
      isValid: {
        value: /* @__PURE__ */ __name((value, predicate) => {
          try {
            (0, test_1.default)(value, "", predicate);
            return true;
          } catch {
            return false;
          }
        }, "value")
      },
      create: {
        value: /* @__PURE__ */ __name((labelOrPredicate, predicate) => (value, label) => {
          if ((0, base_predicate_1.isPredicate)(labelOrPredicate)) {
            const stackFrames = (0, callsites_1.default)();
            (0, test_1.default)(value, label !== null && label !== void 0 ? label : (() => (0, infer_label_1.inferLabel)(stackFrames)), labelOrPredicate);
            return;
          }
          (0, test_1.default)(value, label !== null && label !== void 0 ? label : labelOrPredicate, predicate);
        }, "value")
      }
    });
    var _ow2 = (0, predicates_1.default)((0, modifiers_1.default)(ow2));
    exports2.default = _ow2;
    __exportStar2(require_predicates(), exports2);
    var argument_error_1 = require_argument_error();
    Object.defineProperty(exports2, "ArgumentError", { enumerable: true, get: /* @__PURE__ */ __name(function() {
      return argument_error_1.ArgumentError;
    }, "get") });
  }
});

// node_modules/header-generator/header-generator.js
var require_header_generator = __commonJS({
  "node_modules/header-generator/header-generator.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.HeaderGenerator = exports2.headerGeneratorOptionsShape = void 0;
    var fs_1 = require("fs");
    var generative_bayesian_network_1 = require_generative_bayesian_network();
    var constants_1 = require_constants2();
    var utils_1 = require_utils3();
    var getOw = /* @__PURE__ */ __name(() => require_dist2().default, "getOw");
    var createHeaderGeneratorOptionsShape = /* @__PURE__ */ __name((ow2) => {
      const browserSpecificationShape = {
        name: ow2.string,
        minVersion: ow2.optional.number,
        maxVersion: ow2.optional.number,
        httpVersion: ow2.optional.string
      };
      return {
        browsers: ow2.optional.array.ofType(ow2.any(ow2.object.exactShape(browserSpecificationShape), ow2.string.oneOf(constants_1.SUPPORTED_BROWSERS))),
        operatingSystems: ow2.optional.array.ofType(ow2.string.oneOf(constants_1.SUPPORTED_OPERATING_SYSTEMS)),
        devices: ow2.optional.array.ofType(ow2.string.oneOf(constants_1.SUPPORTED_DEVICES)),
        locales: ow2.optional.array.ofType(ow2.string),
        httpVersion: ow2.optional.string.oneOf(constants_1.SUPPORTED_HTTP_VERSIONS),
        browserListQuery: ow2.optional.string,
        strict: ow2.optional.boolean
      };
    }, "createHeaderGeneratorOptionsShape");
    var shape;
    var getShape = /* @__PURE__ */ __name(() => shape ?? (shape = createHeaderGeneratorOptionsShape(getOw())), "getShape");
    exports2.headerGeneratorOptionsShape = new Proxy({}, {
      get: /* @__PURE__ */ __name((_, key) => Reflect.get(getShape(), key), "get"),
      set: /* @__PURE__ */ __name((_, key, value) => Reflect.set(getShape(), key, value), "set"),
      has: /* @__PURE__ */ __name((_, key) => Reflect.has(getShape(), key), "has"),
      ownKeys: /* @__PURE__ */ __name(() => Reflect.ownKeys(getShape()), "ownKeys"),
      getOwnPropertyDescriptor: /* @__PURE__ */ __name((_, key) => Reflect.getOwnPropertyDescriptor(getShape(), key), "getOwnPropertyDescriptor")
    });
    var HeaderGenerator2 = class {
      static {
        __name(this, "HeaderGenerator");
      }
      /**
       * @param options Default header generation options used - unless overridden.
       */
      constructor(options = {}) {
        Object.defineProperty(this, "globalOptions", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: void 0
        });
        Object.defineProperty(this, "browserListQuery", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: void 0
        });
        Object.defineProperty(this, "inputGeneratorNetwork", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: void 0
        });
        Object.defineProperty(this, "headerGeneratorNetwork", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: void 0
        });
        Object.defineProperty(this, "uniqueBrowsers", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: void 0
        });
        Object.defineProperty(this, "headersOrder", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: void 0
        });
        Object.defineProperty(this, "relaxationOrder", {
          enumerable: true,
          configurable: true,
          writable: true,
          value: [
            "locales",
            "devices",
            "operatingSystems",
            "browsers",
            "browserListQuery"
          ]
        });
        const ow2 = getOw();
        ow2(options, "HeaderGeneratorOptions", ow2.object.partialShape(exports2.headerGeneratorOptionsShape));
        const { browsers = constants_1.SUPPORTED_BROWSERS, operatingSystems = constants_1.SUPPORTED_OPERATING_SYSTEMS, devices = ["desktop"], locales = ["en-US"], httpVersion = "2", browserListQuery = "", strict = false } = options;
        this.globalOptions = {
          browsers: this._prepareBrowsersConfig(browsers, browserListQuery, httpVersion),
          operatingSystems,
          devices,
          locales,
          httpVersion,
          browserListQuery,
          strict
        };
        this.uniqueBrowsers = [];
        this.headersOrder = JSON.parse(Buffer.from("ewogICAgInNhZmFyaSI6IFsKICAgICAgICAiUmVmZXJlciIsCiAgICAgICAgIk9yaWdpbiIsCiAgICAgICAgIkNvbnRlbnQtVHlwZSIsCiAgICAgICAgIkFjY2VwdCIsCiAgICAgICAgIlVwZ3JhZGUtSW5zZWN1cmUtUmVxdWVzdHMiLAogICAgICAgICJVc2VyLUFnZW50IiwKICAgICAgICAiQ29udGVudC1MZW5ndGgiLAogICAgICAgICJBY2NlcHQtRW5jb2RpbmciLAogICAgICAgICJBY2NlcHQtTGFuZ3VhZ2UiLAogICAgICAgICJDb25uZWN0aW9uIiwKICAgICAgICAiSG9zdCIsCiAgICAgICAgIkNvb2tpZSIsCiAgICAgICAgIlNlYy1GZXRjaC1EZXN0IiwKICAgICAgICAiU2VjLUZldGNoLU1vZGUiLAogICAgICAgICJTZWMtRmV0Y2gtU2l0ZSIsCiAgICAgICAgIjptZXRob2QiLAogICAgICAgICI6c2NoZW1lIiwKICAgICAgICAiOmF1dGhvcml0eSIsCiAgICAgICAgIjpwYXRoIiwKICAgICAgICAicmVmZXJlciIsCiAgICAgICAgIm9yaWdpbiIsCiAgICAgICAgImNvbnRlbnQtdHlwZSIsCiAgICAgICAgImFjY2VwdCIsCiAgICAgICAgInVzZXItYWdlbnQiLAogICAgICAgICJjb250ZW50LWxlbmd0aCIsCiAgICAgICAgImFjY2VwdC1lbmNvZGluZyIsCiAgICAgICAgImFjY2VwdC1sYW5ndWFnZSIsCiAgICAgICAgImNvb2tpZSIsCiAgICAgICAgInNlYy1mZXRjaC1kZXN0IiwKICAgICAgICAic2VjLWZldGNoLW1vZGUiLAogICAgICAgICJzZWMtZmV0Y2gtc2l0ZSIKICAgIF0sCiAgICAiY2hyb21lIjogWwogICAgICAgICJIb3N0IiwKICAgICAgICAiQ29ubmVjdGlvbiIsCiAgICAgICAgIkNvbnRlbnQtTGVuZ3RoIiwKICAgICAgICAiQ2FjaGUtQ29udHJvbCIsCiAgICAgICAgInNlYy1jaC11YSIsCiAgICAgICAgInNlYy1jaC11YS1tb2JpbGUiLAogICAgICAgICJzZWMtY2gtdWEtcGxhdGZvcm0iLAogICAgICAgICJPcmlnaW4iLAogICAgICAgICJDb250ZW50LVR5cGUiLAogICAgICAgICJVcGdyYWRlLUluc2VjdXJlLVJlcXVlc3RzIiwKICAgICAgICAiVXNlci1BZ2VudCIsCiAgICAgICAgIkFjY2VwdCIsCiAgICAgICAgIlNlYy1GZXRjaC1TaXRlIiwKICAgICAgICAiU2VjLUZldGNoLU1vZGUiLAogICAgICAgICJTZWMtRmV0Y2gtVXNlciIsCiAgICAgICAgIlNlYy1GZXRjaC1EZXN0IiwKICAgICAgICAiUmVmZXJlciIsCiAgICAgICAgIkFjY2VwdC1FbmNvZGluZyIsCiAgICAgICAgIkFjY2VwdC1MYW5ndWFnZSIsCiAgICAgICAgIkNvb2tpZSIsCiAgICAgICAgIjptZXRob2QiLAogICAgICAgICI6YXV0aG9yaXR5IiwKICAgICAgICAiOnNjaGVtZSIsCiAgICAgICAgIjpwYXRoIiwKICAgICAgICAiY29udGVudC1sZW5ndGgiLAogICAgICAgICJjYWNoZS1jb250cm9sIiwKICAgICAgICAic2VjLWNoLXVhIiwKICAgICAgICAic2VjLWNoLXVhLW1vYmlsZSIsCiAgICAgICAgInNlYy1jaC11YS1wbGF0Zm9ybSIsCiAgICAgICAgIm9yaWdpbiIsCiAgICAgICAgImNvbnRlbnQtdHlwZSIsCiAgICAgICAgInVwZ3JhZGUtaW5zZWN1cmUtcmVxdWVzdHMiLAogICAgICAgICJ1c2VyLWFnZW50IiwKICAgICAgICAiYWNjZXB0IiwKICAgICAgICAic2VjLWZldGNoLXNpdGUiLAogICAgICAgICJzZWMtZmV0Y2gtbW9kZSIsCiAgICAgICAgInNlYy1mZXRjaC11c2VyIiwKICAgICAgICAic2VjLWZldGNoLWRlc3QiLAogICAgICAgICJyZWZlcmVyIiwKICAgICAgICAiYWNjZXB0LWVuY29kaW5nIiwKICAgICAgICAiYWNjZXB0LWxhbmd1YWdlIiwKICAgICAgICAiY29va2llIiwKICAgICAgICAicHJpb3JpdHkiCiAgICBdLAogICAgImZpcmVmb3giOiBbCiAgICAgICAgIkhvc3QiLAogICAgICAgICJVc2VyLUFnZW50IiwKICAgICAgICAiQWNjZXB0IiwKICAgICAgICAiQWNjZXB0LUxhbmd1YWdlIiwKICAgICAgICAiQWNjZXB0LUVuY29kaW5nIiwKICAgICAgICAiQ29udGVudC1UeXBlIiwKICAgICAgICAiQ29udGVudC1MZW5ndGgiLAogICAgICAgICJPcmlnaW4iLAogICAgICAgICJDb25uZWN0aW9uIiwKICAgICAgICAiUmVmZXJlciIsCiAgICAgICAgIkNvb2tpZSIsCiAgICAgICAgIlVwZ3JhZGUtSW5zZWN1cmUtUmVxdWVzdHMiLAogICAgICAgICJTZWMtRmV0Y2gtRGVzdCIsCiAgICAgICAgIlNlYy1GZXRjaC1Nb2RlIiwKICAgICAgICAiU2VjLUZldGNoLVNpdGUiLAogICAgICAgICJTZWMtRmV0Y2gtVXNlciIsCiAgICAgICAgIlByaW9yaXR5IiwKICAgICAgICAiOm1ldGhvZCIsCiAgICAgICAgIjpwYXRoIiwKICAgICAgICAiOmF1dGhvcml0eSIsCiAgICAgICAgIjpzY2hlbWUiLAogICAgICAgICJ1c2VyLWFnZW50IiwKICAgICAgICAiYWNjZXB0IiwKICAgICAgICAiYWNjZXB0LWxhbmd1YWdlIiwKICAgICAgICAiYWNjZXB0LWVuY29kaW5nIiwKICAgICAgICAiY29udGVudC10eXBlIiwKICAgICAgICAiY29udGVudC1sZW5ndGgiLAogICAgICAgICJvcmlnaW4iLAogICAgICAgICJyZWZlcmVyIiwKICAgICAgICAiY29va2llIiwKICAgICAgICAidXBncmFkZS1pbnNlY3VyZS1yZXF1ZXN0cyIsCiAgICAgICAgInNlYy1mZXRjaC1kZXN0IiwKICAgICAgICAic2VjLWZldGNoLW1vZGUiLAogICAgICAgICJzZWMtZmV0Y2gtc2l0ZSIsCiAgICAgICAgInNlYy1mZXRjaC11c2VyIiwKICAgICAgICAicHJpb3JpdHkiLAogICAgICAgICJ0ZSIKICAgIF0sCiAgICAiZWRnZSI6IFsKICAgICAgICAiSG9zdCIsCiAgICAgICAgIkNvbm5lY3Rpb24iLAogICAgICAgICJDb250ZW50LUxlbmd0aCIsCiAgICAgICAgIkNhY2hlLUNvbnRyb2wiLAogICAgICAgICJzZWMtY2gtdWEiLAogICAgICAgICJzZWMtY2gtdWEtbW9iaWxlIiwKICAgICAgICAic2VjLWNoLXVhLXBsYXRmb3JtIiwKICAgICAgICAiT3JpZ2luIiwKICAgICAgICAiQ29udGVudC1UeXBlIiwKICAgICAgICAiVXBncmFkZS1JbnNlY3VyZS1SZXF1ZXN0cyIsCiAgICAgICAgIlVzZXItQWdlbnQiLAogICAgICAgICJBY2NlcHQiLAogICAgICAgICJTZWMtRmV0Y2gtU2l0ZSIsCiAgICAgICAgIlNlYy1GZXRjaC1Nb2RlIiwKICAgICAgICAiU2VjLUZldGNoLVVzZXIiLAogICAgICAgICJTZWMtRmV0Y2gtRGVzdCIsCiAgICAgICAgIlJlZmVyZXIiLAogICAgICAgICJBY2NlcHQtRW5jb2RpbmciLAogICAgICAgICJBY2NlcHQtTGFuZ3VhZ2UiLAogICAgICAgICJDb29raWUiLAogICAgICAgICI6bWV0aG9kIiwKICAgICAgICAiOmF1dGhvcml0eSIsCiAgICAgICAgIjpzY2hlbWUiLAogICAgICAgICI6cGF0aCIsCiAgICAgICAgImNvbnRlbnQtbGVuZ3RoIiwKICAgICAgICAiY2FjaGUtY29udHJvbCIsCiAgICAgICAgInNlYy1jaC11YSIsCiAgICAgICAgInNlYy1jaC11YS1tb2JpbGUiLAogICAgICAgICJzZWMtY2gtdWEtcGxhdGZvcm0iLAogICAgICAgICJvcmlnaW4iLAogICAgICAgICJjb250ZW50LXR5cGUiLAogICAgICAgICJ1cGdyYWRlLWluc2VjdXJlLXJlcXVlc3RzIiwKICAgICAgICAidXNlci1hZ2VudCIsCiAgICAgICAgImFjY2VwdCIsCiAgICAgICAgInNlYy1mZXRjaC1zaXRlIiwKICAgICAgICAic2VjLWZldGNoLW1vZGUiLAogICAgICAgICJzZWMtZmV0Y2gtdXNlciIsCiAgICAgICAgInNlYy1mZXRjaC1kZXN0IiwKICAgICAgICAicmVmZXJlciIsCiAgICAgICAgImFjY2VwdC1lbmNvZGluZyIsCiAgICAgICAgImFjY2VwdC1sYW5ndWFnZSIsCiAgICAgICAgImNvb2tpZSIsCiAgICAgICAgInByaW9yaXR5IgogICAgXQp9Cg==", "base64").toString());
        const uniqueBrowserStrings = JSON.parse(Buffer.from("WyJjaHJvbWUvMTQ3LjAuMC4wfDIiLCJlZGdlLzE0Ny4wLjAuMHwyIiwic2FmYXJpLzI2LjR8MiIsImNocm9tZS8xNDcuMC4wLjB8MSIsInNhZmFyaS8yNi4zfDIiLCJjaHJvbWUvMTQ2LjAuMC4wfDIiLCJmaXJlZm94LzE1MC4wfDIiLCJzYWZhcmkvMjYuMnwyIiwic2FmYXJpLzE4LjV8MiIsInNhZmFyaS8yNi4wLjF8MiIsImZpcmVmb3gvMTM1LjB8MiIsImNocm9tZS8xNDguMC4wLjB8MiIsImNocm9tZS8xNDIuMC4wLjB8MiIsInNhZmFyaS8xOC4zfDIiLCJjaHJvbWUvMTQ0LjAuMC4wfDIiLCJzYWZhcmkvMTguMnwyIiwic2FmYXJpLzI2LjMuMXwyIiwic2FmYXJpLzE4Ljd8MiIsImVkZ2UvMTI5LjAuMC4wfDIiLCJzYWZhcmkvMTguNy40fDIiLCJzYWZhcmkvMTguMXwyIiwic2FmYXJpLzE4LjZ8MiIsInNhZmFyaS8xOC43LjV8MiIsImNocm9tZS8xNDUuMC4wLjB8MiIsImNocm9tZS8xMjcuMC4wLjB8MiIsInNhZmFyaS8xNi42fDIiLCJjaHJvbWUvMTQxLjAuMC4wfDIiLCJlZGdlLzE0Ny4wLjAuMHwxIiwiY2hyb21lLzEyMS4wLjAuMHwyIiwiY2hyb21lLzE0My4wLjAuMHwyIiwiY2hyb21lLzEyOC4wLjAuMHwyIiwic2FmYXJpLzE3LjIuMXwyIiwic2FmYXJpLzI2LjV8MiIsImNocm9tZS8xMTYuMC4wLjB8MiIsImNocm9tZS8xMzguMC4wLjB8MiIsInNhZmFyaS8yNi4xfDIiLCJzYWZhcmkvMTcuNnwyIiwiZmlyZWZveC8xNTEuMHwyIiwiY2hyb21lLzEzMC4wLjAuMHwyIiwiY2hyb21lLzExNS4wLjAuMHwyIiwiZWRnZS8xNDYuMC4wLjB8MiIsImNocm9tZS8xNDkuMC4wLjB8MiIsImNocm9tZS8xNDAuMC4wLjB8MiIsInNhZmFyaS8xNi40fDIiLCJzYWZhcmkvMTguMS4xfDIiLCJlZGdlLzE0NC4wLjAuMHwyIiwiZWRnZS8xMjguMC4wLjB8MiIsImNocm9tZS8xMDkuMC4wLjB8MiIsImNocm9tZS8xMzkuMC4wLjB8MiIsImVkZ2UvMTQzLjAuMC4wfDIiLCJlZGdlLzE0Ni4wLjAuMHwxIiwic2FmYXJpLzI2LjR8MSIsInNhZmFyaS8xNy40fDIiLCJjaHJvbWUvMTQzLjAuMC4wfDEiLCJjaHJvbWUvMTMxLjAuMC4wfDIiLCJzYWZhcmkvMTguNHwyIiwic2FmYXJpLzE4LjAuMXwyIiwiY2hyb21lLzEzNC4wLjAuMHwyIiwic2FmYXJpLzE2LjUuMnwyIiwic2FmYXJpLzI2LjQuMnwyIiwiY2hyb21lLzEyMC4wLjAuMHwyIiwiY2hyb21lLzEzNy4wLjAuMHwyIiwic2FmYXJpLzI2LjB8MiIsInNhZmFyaS8xNi42LjF8MiIsImZpcmVmb3gvMTQ3LjB8MiIsImVkZ2UvMTQ1LjAuMC4wfDIiLCJjaHJvbWUvMTM1LjAuMC4wfDIiLCJzYWZhcmkvMTguNXwxIiwic2FmYXJpLzE3LjV8MiIsImNocm9tZS80NS4wLjg5MDkuMTU5MXwyIiwiY2hyb21lLzE0NS4wLjAuMHwxIiwiY2hyb21lLzkxLjAuNDQ1MC4wfDIiLCJzYWZhcmkvMTcuN3wyIiwiY2hyb21lLzEyNS4wLjAuMHwyIiwiY2hyb21lLzEyNi4wLjAuMHwyIiwiY2hyb21lLzExMy4wLjAuMHwyIiwiY2hyb21lLzEwMS4wLjQ5NTEuNTR8MiIsImNocm9tZS8xMDguMC4wLjB8MiIsImVkZ2UvMTQ4LjAuMC4wfDIiLCJjaHJvbWUvMTQyLjAuMC4wfDEiLCJjaHJvbWUvMTQ3LjAuNzcyNy41NnwyIiwic2FmYXJpLzE3LjQuMXwyIiwiZWRnZS8xMjMuMC4wLjB8MiIsImNocm9tZS8xMzYuMC4wLjB8MiIsInNhZmFyaS8xNi42LjJ8MiIsImNocm9tZS8xMTkuMC4wLjB8MiIsImNocm9tZS8xNDIuMC43NDQ0LjEzOHwyIiwic2FmYXJpLzE4LjMuMXwyIiwiZWRnZS8xMzguMC4wLjB8MiIsImNocm9tZS8xNDYuMC4wLjB8MSIsImZpcmVmb3gvMTM2LjB8MiIsImNocm9tZS8xMTQuMC4wLjB8MiIsInNhZmFyaS8xNi41fDIiLCJjaHJvbWUvMTM4LjAuNzIwNC4yMzV8MiIsImNocm9tZS81OS4wLjkyNzMuMTI5M3wyIiwiY2hyb21lLzE0NC4wLjc1NTkuOTV8MiIsInNhZmFyaS8xNy4zfDIiLCJlZGdlLzE0Mi4wLjAuMHwyIiwic2FmYXJpLzE4LjcuM3wyIiwiY2hyb21lLzEzOC4wLjcyMDQuNjN8MiIsImZpcmVmb3gvMTQ5LjB8MiIsInNhZmFyaS8xNy44fDIiLCJzYWZhcmkvMTUuNi44fDIiLCJzYWZhcmkvMTcuMy4xfDIiLCJjaHJvbWUvMTQ3LjAuNzcyNy4xMTF8MiIsImNocm9tZS8xMjQuMC4wLjB8MiIsImNocm9tZS8xMjIuMC4wLjB8MiIsInNhZmFyaS8xNS42Ljd8MiIsImNocm9tZS8xMDcuMC4wLjB8MiIsImZpcmVmb3gvMTQ2LjB8MiIsImVkZ2UvMTIyLjAuMC4wfDIiLCJzYWZhcmkvMTYuMnwyIiwiY2hyb21lLzEwMy4wLjAuMHwyIiwiY2hyb21lLzkwLjAuNDQzMC4yMTJ8MiIsInNhZmFyaS8xNy4xLjJ8MiIsImNocm9tZS8xMzIuMC4wLjB8MiIsInNhZmFyaS8xOC4wfDIiLCJjaHJvbWUvMTMwLjAuNjcyMy43M3wyIiwiY2hyb21lLzEzMy4wLjAuMHwyIiwiZmlyZWZveC8xNDIuMHwyIiwic2FmYXJpLzE3LjB8MiIsInNhZmFyaS8xNy4xfDIiLCJjaHJvbWUvOTYuMC40NjY0LjExMHwxIiwic2FmYXJpLzE4LjcuN3wyIiwiY2hyb21lLzE0Ny4wLjc3MjcuMTE2fDEiLCJzYWZhcmkvMTguNy4yfDIiLCJzYWZhcmkvMTUuNi4xfDIiLCJjaHJvbWUvMTE2LjAuMC4wfDEiLCJzYWZhcmkvMTcuMnwyIiwic2FmYXJpLzE4LjQuMXwyIiwiZWRnZS8xMzUuMC4zMTc5LjU0fDIiLCJzYWZhcmkvMjYuNC4xfDIiLCJjaHJvbWUvMTA2LjAuMC4wfDIiLCJzYWZhcmkvMTYuMXwyIiwiY2hyb21lLzkxLjAuNDQ3Mi4xMjR8MiIsImNocm9tZS8xMzIuMC42Nzg4Ljc2fDIiLCJzYWZhcmkvMTYuM3wyIl0=", "base64").toString());
        for (const browserString of uniqueBrowserStrings) {
          if (browserString !== constants_1.MISSING_VALUE_DATASET_TOKEN) {
            this.uniqueBrowsers.push(this.prepareHttpBrowserObject(browserString));
          }
        }
        this.inputGeneratorNetwork = new generative_bayesian_network_1.BayesianNetwork({
          path: Buffer.from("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", "base64")
        });
        this.headerGeneratorNetwork = new generative_bayesian_network_1.BayesianNetwork({
          path: Buffer.from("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", "base64")
        });
      }
      /**
       * Generates a single set of ordered headers using a combination of the default options specified in the constructor
       * and their possible overrides provided here.
       * @param options Specifies options that should be overridden for this one call.
       * @param requestDependentHeaders Specifies known values of headers dependent on the particular request.
       */
      getHeaders(options = {}, requestDependentHeaders = {}, userAgentValues) {
        const ow2 = getOw();
        ow2(options, "HeaderGeneratorOptions", ow2.object.partialShape(exports2.headerGeneratorOptionsShape));
        for (const [key, value] of Object.entries(options)) {
          if (!value) {
            delete options[key];
          }
        }
        const headerOptions = { ...this.globalOptions, ...options };
        const possibleAttributeValues = this._getPossibleAttributeValues(headerOptions);
        const [http1Constraints, http2Constraints] = userAgentValues ? [
          generative_bayesian_network_1.utils.getConstraintClosure(this.headerGeneratorNetwork, {
            "User-Agent": userAgentValues
          }),
          generative_bayesian_network_1.utils.getConstraintClosure(this.headerGeneratorNetwork, {
            "user-agent": userAgentValues
          })
        ] : [null, null];
        const inputConstraints = Object.entries(possibleAttributeValues).reduce((acc, [key, value]) => {
          if (key === "*BROWSER_HTTP") {
            acc[key] = value.filter((x) => {
              const [browserName, httpVersion] = x.split("|");
              let httpValues = http2Constraints;
              if (httpVersion === "1" || !http2Constraints || Object.keys(http2Constraints).length === 0) {
                httpValues = http1Constraints;
              }
              return httpValues?.["*BROWSER"].includes(browserName) ?? true;
            });
            return acc;
          }
          acc[key] = value.filter((x) => (http1Constraints?.[key]?.includes(x) || http2Constraints?.[key]?.includes(x)) ?? true);
          return acc;
        }, {});
        const inputSample = this.inputGeneratorNetwork.generateConsistentSampleWhenPossible(inputConstraints);
        if (Object.keys(inputSample).length === 0) {
          if (headerOptions.httpVersion === "1") {
            const headers2 = this.getHeaders({
              ...options,
              httpVersion: "2"
            }, requestDependentHeaders, userAgentValues);
            const pascalize = /* @__PURE__ */ __name((name) => {
              return name.split("-").map((part) => {
                return part[0].toUpperCase() + part.slice(1).toLowerCase();
              }).join("-");
            }, "pascalize");
            const converted2to1 = Object.fromEntries(Object.entries(headers2).map(([name, value]) => {
              if (name.startsWith("sec-ch-ua")) {
                return [name, value];
              }
              if (["dnt", "rtt", "ect"].includes(name)) {
                return [name.toUpperCase(), value];
              }
              return [pascalize(name), value];
            }));
            return this.orderHeaders(converted2to1);
          }
          const relaxationIndex = this.relaxationOrder.findIndex((key) => options[key] !== void 0);
          if (options.strict || relaxationIndex === -1) {
            throw new Error("No headers based on this input can be generated. Please relax or change some of the requirements you specified.");
          }
          const relaxedOptions = { ...options };
          const relaxationKey = this.relaxationOrder[relaxationIndex];
          delete relaxedOptions[relaxationKey];
          return this.getHeaders(relaxedOptions, requestDependentHeaders, userAgentValues);
        }
        const generatedSample = this.headerGeneratorNetwork.generateSample(inputSample);
        const generatedHttpAndBrowser = this.prepareHttpBrowserObject(generatedSample[constants_1.BROWSER_HTTP_NODE_NAME]);
        let secFetchAttributeNames = constants_1.HTTP2_SEC_FETCH_ATTRIBUTES;
        let acceptLanguageFieldName = "accept-language";
        if (generatedHttpAndBrowser.httpVersion !== "2") {
          acceptLanguageFieldName = "Accept-Language";
          secFetchAttributeNames = constants_1.HTTP1_SEC_FETCH_ATTRIBUTES;
        }
        generatedSample[acceptLanguageFieldName] = this._getAcceptLanguageField(headerOptions.locales);
        const isChrome = generatedHttpAndBrowser.name === "chrome";
        const isFirefox = generatedHttpAndBrowser.name === "firefox";
        const isEdge = generatedHttpAndBrowser.name === "edge";
        const hasSecFetch = isChrome && generatedHttpAndBrowser.version[0] >= 76 || isFirefox && generatedHttpAndBrowser.version[0] >= 90 || isEdge && generatedHttpAndBrowser.version[0] >= 79;
        if (hasSecFetch) {
          generatedSample[secFetchAttributeNames.site] = "same-site";
          generatedSample[secFetchAttributeNames.mode] = "navigate";
          generatedSample[secFetchAttributeNames.user] = "?1";
          generatedSample[secFetchAttributeNames.dest] = "document";
        }
        for (const attribute of Object.keys(generatedSample)) {
          if (attribute.toLowerCase() === "connection" && generatedSample[attribute] === "close")
            delete generatedSample[attribute];
          if (attribute.startsWith("*") || generatedSample[attribute] === constants_1.MISSING_VALUE_DATASET_TOKEN)
            delete generatedSample[attribute];
        }
        return this.orderHeaders({
          ...generatedSample,
          ...requestDependentHeaders
        }, this.headersOrder[generatedHttpAndBrowser.name]);
      }
      /**
       * Returns a new object that contains ordered headers.
       * @param headers Specifies known values of headers dependent on the particular request.
       * @param order An array of ordered header names, optional (will be deducted from `user-agent`).
       */
      orderHeaders(headers, order = this.getOrderFromUserAgent(headers)) {
        const orderedSample = {};
        for (const attribute of order) {
          if (attribute in headers) {
            orderedSample[attribute] = headers[attribute];
          }
        }
        for (const attribute of Object.keys(headers)) {
          if (!order.includes(attribute)) {
            orderedSample[attribute] = headers[attribute];
          }
        }
        return orderedSample;
      }
      _prepareBrowsersConfig(browsers, browserListQuery, httpVersion) {
        let finalBrowsers = browsers;
        if (browserListQuery) {
          finalBrowsers = (0, utils_1.getBrowsersFromQuery)(browserListQuery);
        }
        return finalBrowsers.map((browser) => {
          if (typeof browser === "string") {
            return { name: browser, httpVersion };
          }
          browser.httpVersion = httpVersion;
          return browser;
        });
      }
      _getBrowserHttpOptions(browsers) {
        const browserHttpOptions = [];
        for (const browser of browsers) {
          for (const browserOption of this.uniqueBrowsers) {
            if (browser.name === browserOption.name) {
              const browserMajorVersion = browserOption.version[0];
              if ((!browser.minVersion || browser.minVersion <= browserMajorVersion) && (!browser.maxVersion || browser.maxVersion >= browserMajorVersion) && browser.httpVersion === browserOption.httpVersion) {
                browserHttpOptions.push(browserOption.completeString);
              }
            }
          }
        }
        return browserHttpOptions;
      }
      _getPossibleAttributeValues(headerOptions) {
        const { browsers: optionsBrowser, browserListQuery, httpVersion, operatingSystems } = headerOptions;
        const browsers = this._prepareBrowsersConfig(optionsBrowser, browserListQuery, httpVersion);
        const browserHttpOptions = this._getBrowserHttpOptions(browsers);
        const possibleAttributeValues = {};
        possibleAttributeValues[constants_1.BROWSER_HTTP_NODE_NAME] = browserHttpOptions;
        possibleAttributeValues[constants_1.OPERATING_SYSTEM_NODE_NAME] = operatingSystems;
        if (headerOptions.devices) {
          possibleAttributeValues[constants_1.DEVICE_NODE_NAME] = headerOptions.devices;
        }
        return possibleAttributeValues;
      }
      _getAcceptLanguageField(localesFromOptions) {
        let locales = localesFromOptions;
        let highLevelLocales = [];
        for (const locale of locales) {
          if (!locale.includes("-")) {
            highLevelLocales.push(locale);
          }
        }
        for (const locale of locales) {
          if (!highLevelLocales.includes(locale)) {
            let highLevelEquivalentPresent = false;
            for (const highLevelLocale of highLevelLocales) {
              if (locale.includes(highLevelLocale)) {
                highLevelEquivalentPresent = true;
                break;
              }
            }
            if (!highLevelEquivalentPresent)
              highLevelLocales.push(locale);
          }
        }
        highLevelLocales = (0, utils_1.shuffleArray)(highLevelLocales);
        locales = (0, utils_1.shuffleArray)(locales);
        const localesInAddingOrder = [];
        for (const highLevelLocale of highLevelLocales) {
          for (const locale of locales) {
            if (locale.includes(highLevelLocale) && !highLevelLocales.includes(locale)) {
              localesInAddingOrder.push(locale);
            }
          }
          localesInAddingOrder.push(highLevelLocale);
        }
        let acceptLanguageFieldValue = localesInAddingOrder[0];
        for (let x = 1; x < localesInAddingOrder.length; x++) {
          acceptLanguageFieldValue += `,${localesInAddingOrder[x]};q=${1 - x * 0.1}`;
        }
        return acceptLanguageFieldValue;
      }
      /**
       * Extract structured information about a browser and http version in the form of an object from httpBrowserString.
       * @param httpBrowserString A string containing the browser name, version and http version, such as `chrome/88.0.4324.182|2`.
       */
      prepareHttpBrowserObject(httpBrowserString) {
        const [browserString, httpVersion] = httpBrowserString.split("|");
        let browserObject;
        if (browserString === constants_1.MISSING_VALUE_DATASET_TOKEN) {
          browserObject = { name: constants_1.MISSING_VALUE_DATASET_TOKEN };
        } else {
          browserObject = this.prepareBrowserObject(browserString);
        }
        return {
          ...browserObject,
          httpVersion,
          completeString: httpBrowserString
        };
      }
      /**
       * Extract structured information about a browser in the form of an object from browserString.
       * @param browserString A string containing the browser name and version, e.g. `chrome/88.0.4324.182`.
       */
      prepareBrowserObject(browserString) {
        const nameVersionSplit = browserString.split("/");
        const versionSplit = nameVersionSplit[1].split(".");
        const preparedVersion = [];
        for (const versionPart of versionSplit) {
          preparedVersion.push(parseInt(versionPart, 10));
        }
        return {
          name: nameVersionSplit[0],
          version: preparedVersion,
          completeString: browserString
        };
      }
      /**
       * Returns a new object containing header names ordered by their appearance in the given browser.
       * @param headers Non-normalized request headers
       * @returns Correct header order for the given browser.
       */
      getOrderFromUserAgent(headers) {
        const userAgent = (0, utils_1.getUserAgent)(headers);
        const browser = (0, utils_1.getBrowser)(userAgent);
        if (!browser) {
          return [];
        }
        return this.headersOrder[browser] ?? [];
      }
    };
    exports2.HeaderGenerator = HeaderGenerator2;
  }
});

// node_modules/header-generator/presets.js
var require_presets = __commonJS({
  "node_modules/header-generator/presets.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.MODERN_IOS = exports2.MODERN_ANDROID = exports2.MODERN_MACOS_CHROME = exports2.MODERN_MACOS_FIREFOX = exports2.MODERN_MACOS = exports2.MODERN_WINDOWS_CHROME = exports2.MODERN_WINDOWS_FIREFOX = exports2.MODERN_WINDOWS = exports2.MODERN_LINUX_CHROME = exports2.MODERN_LINUX_FIREFOX = exports2.MODERN_LINUX = exports2.MODERN_MOBILE = exports2.MODERN_DESKTOP = void 0;
    exports2.MODERN_DESKTOP = {
      browserListQuery: "last 5 versions"
    };
    exports2.MODERN_MOBILE = {
      ...exports2.MODERN_DESKTOP,
      devices: ["mobile"]
    };
    exports2.MODERN_LINUX = {
      ...exports2.MODERN_DESKTOP,
      operatingSystems: ["linux"]
    };
    exports2.MODERN_LINUX_FIREFOX = {
      browserListQuery: "last 5 firefox versions",
      operatingSystems: ["linux"]
    };
    exports2.MODERN_LINUX_CHROME = {
      browserListQuery: "last 5 chrome versions",
      operatingSystems: ["linux"]
    };
    exports2.MODERN_WINDOWS = {
      ...exports2.MODERN_DESKTOP,
      operatingSystems: ["windows"]
    };
    exports2.MODERN_WINDOWS_FIREFOX = {
      browserListQuery: "last 5 firefox versions",
      operatingSystems: ["windows"]
    };
    exports2.MODERN_WINDOWS_CHROME = {
      browserListQuery: "last 5 chrome versions",
      operatingSystems: ["windows"]
    };
    exports2.MODERN_MACOS = {
      ...exports2.MODERN_DESKTOP,
      operatingSystems: ["macos"]
    };
    exports2.MODERN_MACOS_FIREFOX = {
      browserListQuery: "last 5 firefox versions",
      operatingSystems: ["macos"]
    };
    exports2.MODERN_MACOS_CHROME = {
      browserListQuery: "last 5 chrome versions",
      operatingSystems: ["macos"]
    };
    exports2.MODERN_ANDROID = {
      ...exports2.MODERN_MOBILE,
      operatingSystems: ["android"]
    };
    exports2.MODERN_IOS = {
      ...exports2.MODERN_MOBILE,
      operatingSystems: ["ios"]
    };
  }
});

// node_modules/header-generator/index.js
var require_header_generator2 = __commonJS({
  "node_modules/header-generator/index.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.PRESETS = void 0;
    var tslib_1 = (init_tslib_es6(), __toCommonJS(tslib_es6_exports));
    tslib_1.__exportStar(require_header_generator(), exports2);
    exports2.PRESETS = tslib_1.__importStar(require_presets());
  }
});

// src/index.ts
var index_exports = {};
__export(index_exports, {
  AbortError: () => AbortError,
  CacheError: () => CacheError,
  CancelError: () => CancelError2,
  HTTPError: () => HTTPError,
  MaxRedirectsError: () => MaxRedirectsError,
  Options: () => Options,
  ParseError: () => ParseError,
  ReadError: () => ReadError,
  RequestError: () => RequestError,
  RetryError: () => RetryError,
  TimeoutError: () => TimeoutError,
  TransformHeadersAgent: () => TransformHeadersAgent,
  UploadError: () => UploadError,
  calculateRetryDelay: () => calculate_retry_delay_default,
  create: () => create_default,
  generateRequestId: () => generateRequestId,
  getAgents: () => getAgents,
  got: () => got,
  gotScraping: () => gotScraping,
  hooks: () => hooks,
  isResponseOk: () => isResponseOk,
  parseBody: () => parseBody,
  parseLinkHeader: () => parseLinkHeader,
  publishError: () => publishError,
  publishRedirect: () => publishRedirect,
  publishRequestCreate: () => publishRequestCreate,
  publishRequestStart: () => publishRequestStart,
  publishResponseEnd: () => publishResponseEnd,
  publishResponseStart: () => publishResponseStart,
  publishRetry: () => publishRetry
});
module.exports = __toCommonJS(index_exports);
var import_node_http5 = __toESM(require("node:http"));
var import_node_https3 = __toESM(require("node:https"));

// node_modules/got/dist/source/create.js
var import_promises2 = require("node:timers/promises");

// node_modules/@sindresorhus/is/distribution/utilities.js
function keysOf(value) {
  return Object.keys(value);
}
__name(keysOf, "keysOf");

// node_modules/@sindresorhus/is/distribution/index.js
var typedArrayTypeNames = [
  "Int8Array",
  "Uint8Array",
  "Uint8ClampedArray",
  "Int16Array",
  "Uint16Array",
  "Int32Array",
  "Uint32Array",
  "Float32Array",
  "Float64Array",
  "BigInt64Array",
  "BigUint64Array"
];
function isTypedArrayName(name) {
  return typedArrayTypeNames.includes(name);
}
__name(isTypedArrayName, "isTypedArrayName");
var objectTypeNames = [
  "Function",
  "Generator",
  "AsyncGenerator",
  "GeneratorFunction",
  "AsyncGeneratorFunction",
  "AsyncFunction",
  "Observable",
  "Array",
  "Buffer",
  "Blob",
  "Object",
  "RegExp",
  "Date",
  "Error",
  "Map",
  "Set",
  "WeakMap",
  "WeakSet",
  "WeakRef",
  "ArrayBuffer",
  "SharedArrayBuffer",
  "DataView",
  "Promise",
  "URL",
  "FormData",
  "URLSearchParams",
  "HTMLElement",
  "NaN",
  ...typedArrayTypeNames
];
function isObjectTypeName(name) {
  return objectTypeNames.includes(name);
}
__name(isObjectTypeName, "isObjectTypeName");
var primitiveTypeNames = [
  "null",
  "undefined",
  "string",
  "number",
  "bigint",
  "boolean",
  "symbol"
];
function isPrimitiveTypeName(name) {
  return primitiveTypeNames.includes(name);
}
__name(isPrimitiveTypeName, "isPrimitiveTypeName");
var assertionTypeDescriptions = [
  "positive number",
  "negative number",
  "Class",
  "string with a number",
  "null or undefined",
  "Iterable",
  "AsyncIterable",
  "native Promise",
  "EnumCase",
  "string with a URL",
  "truthy",
  "falsy",
  "primitive",
  "integer",
  "plain object",
  "TypedArray",
  "array-like",
  "tuple-like",
  "Node.js Stream",
  "infinite number",
  "empty array",
  "non-empty array",
  "empty string",
  "empty string or whitespace",
  "non-empty string",
  "non-empty string and not whitespace",
  "empty object",
  "non-empty object",
  "empty set",
  "non-empty set",
  "empty map",
  "non-empty map",
  "PropertyKey",
  "even integer",
  "odd integer",
  "T",
  "in range",
  "predicate returns truthy for any value",
  "predicate returns truthy for all values",
  "valid Date",
  "valid length",
  "whitespace string",
  ...objectTypeNames,
  ...primitiveTypeNames
];
var getObjectType = /* @__PURE__ */ __name((value) => {
  const objectTypeName = Object.prototype.toString.call(value).slice(8, -1);
  if (/HTML\w+Element/.test(objectTypeName) && isHtmlElement(value)) {
    return "HTMLElement";
  }
  if (isObjectTypeName(objectTypeName)) {
    return objectTypeName;
  }
  return void 0;
}, "getObjectType");
function detect(value) {
  if (value === null) {
    return "null";
  }
  switch (typeof value) {
    case "undefined": {
      return "undefined";
    }
    case "string": {
      return "string";
    }
    case "number": {
      return Number.isNaN(value) ? "NaN" : "number";
    }
    case "boolean": {
      return "boolean";
    }
    case "function": {
      return "Function";
    }
    case "bigint": {
      return "bigint";
    }
    case "symbol": {
      return "symbol";
    }
    default:
  }
  if (isObservable(value)) {
    return "Observable";
  }
  if (isArray(value)) {
    return "Array";
  }
  if (isBuffer(value)) {
    return "Buffer";
  }
  const tagType = getObjectType(value);
  if (tagType && tagType !== "Object") {
    return tagType;
  }
  if (hasPromiseApi(value)) {
    return "Promise";
  }
  if (value instanceof String || value instanceof Boolean || value instanceof Number) {
    throw new TypeError("Please don't use object wrappers for primitive types");
  }
  return "Object";
}
__name(detect, "detect");
function hasPromiseApi(value) {
  return isFunction(value?.then) && isFunction(value?.catch);
}
__name(hasPromiseApi, "hasPromiseApi");
var is = Object.assign(detect, {
  all: isAll,
  any: isAny,
  array: isArray,
  arrayBuffer: isArrayBuffer,
  arrayLike: isArrayLike,
  asyncFunction: isAsyncFunction,
  asyncGenerator: isAsyncGenerator,
  asyncGeneratorFunction: isAsyncGeneratorFunction,
  asyncIterable: isAsyncIterable,
  bigint: isBigint,
  bigInt64Array: isBigInt64Array,
  bigUint64Array: isBigUint64Array,
  blob: isBlob,
  boolean: isBoolean,
  boundFunction: isBoundFunction,
  buffer: isBuffer,
  class: isClass,
  dataView: isDataView,
  date: isDate,
  detect,
  directInstanceOf: isDirectInstanceOf,
  emptyArray: isEmptyArray,
  emptyMap: isEmptyMap,
  emptyObject: isEmptyObject,
  emptySet: isEmptySet,
  emptyString: isEmptyString,
  emptyStringOrWhitespace: isEmptyStringOrWhitespace,
  enumCase: isEnumCase,
  error: isError,
  evenInteger: isEvenInteger,
  falsy: isFalsy,
  float32Array: isFloat32Array,
  float64Array: isFloat64Array,
  formData: isFormData,
  function: isFunction,
  generator: isGenerator,
  generatorFunction: isGeneratorFunction,
  htmlElement: isHtmlElement,
  infinite: isInfinite,
  inRange: isInRange,
  int16Array: isInt16Array,
  int32Array: isInt32Array,
  int8Array: isInt8Array,
  integer: isInteger,
  iterable: isIterable,
  map: isMap,
  nan: isNan,
  nativePromise: isNativePromise,
  negativeNumber: isNegativeNumber,
  nodeStream: isNodeStream,
  nonEmptyArray: isNonEmptyArray,
  nonEmptyMap: isNonEmptyMap,
  nonEmptyObject: isNonEmptyObject,
  nonEmptySet: isNonEmptySet,
  nonEmptyString: isNonEmptyString,
  nonEmptyStringAndNotWhitespace: isNonEmptyStringAndNotWhitespace,
  null: isNull,
  nullOrUndefined: isNullOrUndefined,
  number: isNumber,
  numericString: isNumericString,
  object: isObject,
  observable: isObservable,
  oddInteger: isOddInteger,
  plainObject: isPlainObject,
  positiveNumber: isPositiveNumber,
  primitive: isPrimitive,
  promise: isPromise,
  propertyKey: isPropertyKey,
  regExp: isRegExp,
  safeInteger: isSafeInteger,
  set: isSet,
  sharedArrayBuffer: isSharedArrayBuffer,
  string: isString,
  symbol: isSymbol,
  truthy: isTruthy,
  tupleLike: isTupleLike,
  typedArray: isTypedArray,
  uint16Array: isUint16Array,
  uint32Array: isUint32Array,
  uint8Array: isUint8Array,
  uint8ClampedArray: isUint8ClampedArray,
  undefined: isUndefined,
  urlInstance: isUrlInstance,
  urlSearchParams: isUrlSearchParams,
  urlString: isUrlString,
  optional: isOptional,
  validDate: isValidDate,
  validLength: isValidLength,
  weakMap: isWeakMap,
  weakRef: isWeakRef,
  weakSet: isWeakSet,
  whitespaceString: isWhitespaceString
});
function isAbsoluteModule2(remainder) {
  return (value) => isInteger(value) && Math.abs(value % 2) === remainder;
}
__name(isAbsoluteModule2, "isAbsoluteModule2");
function validatePredicateArray(predicateArray, allowEmpty) {
  if (predicateArray.length === 0) {
    if (allowEmpty) {
    } else {
      throw new TypeError("Invalid predicate array");
    }
    return;
  }
  for (const predicate of predicateArray) {
    if (!isFunction(predicate)) {
      throw new TypeError(`Invalid predicate: ${JSON.stringify(predicate)}`);
    }
  }
}
__name(validatePredicateArray, "validatePredicateArray");
function isAll(predicate, ...values) {
  if (Array.isArray(predicate)) {
    const predicateArray = predicate;
    validatePredicateArray(predicateArray, values.length === 0);
    const combinedPredicate = /* @__PURE__ */ __name((value) => predicateArray.every((singlePredicate) => singlePredicate(value)), "combinedPredicate");
    if (values.length === 0) {
      return combinedPredicate;
    }
    return predicateOnArray(Array.prototype.every, combinedPredicate, values);
  }
  return predicateOnArray(Array.prototype.every, predicate, values);
}
__name(isAll, "isAll");
function isAny(predicate, ...values) {
  if (Array.isArray(predicate)) {
    const predicateArray = predicate;
    validatePredicateArray(predicateArray, values.length === 0);
    const combinedPredicate = /* @__PURE__ */ __name((value) => predicateArray.some((singlePredicate) => singlePredicate(value)), "combinedPredicate");
    if (values.length === 0) {
      return combinedPredicate;
    }
    return predicateOnArray(Array.prototype.some, combinedPredicate, values);
  }
  return predicateOnArray(Array.prototype.some, predicate, values);
}
__name(isAny, "isAny");
function isOptional(value, predicate) {
  return isUndefined(value) || predicate(value);
}
__name(isOptional, "isOptional");
function isArray(value, assertion) {
  if (!Array.isArray(value)) {
    return false;
  }
  if (!isFunction(assertion)) {
    return true;
  }
  return value.every((element) => assertion(element));
}
__name(isArray, "isArray");
function isArrayBuffer(value) {
  return getObjectType(value) === "ArrayBuffer";
}
__name(isArrayBuffer, "isArrayBuffer");
function isArrayLike(value) {
  return !isNullOrUndefined(value) && !isFunction(value) && isValidLength(value.length);
}
__name(isArrayLike, "isArrayLike");
function isAsyncFunction(value) {
  return getObjectType(value) === "AsyncFunction";
}
__name(isAsyncFunction, "isAsyncFunction");
function isAsyncGenerator(value) {
  return isAsyncIterable(value) && isFunction(value.next) && isFunction(value.throw);
}
__name(isAsyncGenerator, "isAsyncGenerator");
function isAsyncGeneratorFunction(value) {
  return getObjectType(value) === "AsyncGeneratorFunction";
}
__name(isAsyncGeneratorFunction, "isAsyncGeneratorFunction");
function isAsyncIterable(value) {
  return isFunction(value?.[Symbol.asyncIterator]);
}
__name(isAsyncIterable, "isAsyncIterable");
function isBigint(value) {
  return typeof value === "bigint";
}
__name(isBigint, "isBigint");
function isBigInt64Array(value) {
  return getObjectType(value) === "BigInt64Array";
}
__name(isBigInt64Array, "isBigInt64Array");
function isBigUint64Array(value) {
  return getObjectType(value) === "BigUint64Array";
}
__name(isBigUint64Array, "isBigUint64Array");
function isBlob(value) {
  return getObjectType(value) === "Blob";
}
__name(isBlob, "isBlob");
function isBoolean(value) {
  return value === true || value === false;
}
__name(isBoolean, "isBoolean");
function isBoundFunction(value) {
  return isFunction(value) && !Object.hasOwn(value, "prototype");
}
__name(isBoundFunction, "isBoundFunction");
function isBuffer(value) {
  return value?.constructor?.isBuffer?.(value) ?? false;
}
__name(isBuffer, "isBuffer");
function isClass(value) {
  return isFunction(value) && /^class(\s+|{)/.test(value.toString());
}
__name(isClass, "isClass");
function isDataView(value) {
  return getObjectType(value) === "DataView";
}
__name(isDataView, "isDataView");
function isDate(value) {
  return getObjectType(value) === "Date";
}
__name(isDate, "isDate");
function isDirectInstanceOf(instance, class_) {
  if (instance === void 0 || instance === null) {
    return false;
  }
  return Object.getPrototypeOf(instance) === class_.prototype;
}
__name(isDirectInstanceOf, "isDirectInstanceOf");
function isEmptyArray(value) {
  return isArray(value) && value.length === 0;
}
__name(isEmptyArray, "isEmptyArray");
function isEmptyMap(value) {
  return isMap(value) && value.size === 0;
}
__name(isEmptyMap, "isEmptyMap");
function isEmptyObject(value) {
  return isObject(value) && !isMap(value) && !isSet(value) && Object.keys(value).length === 0;
}
__name(isEmptyObject, "isEmptyObject");
function isEmptySet(value) {
  return isSet(value) && value.size === 0;
}
__name(isEmptySet, "isEmptySet");
function isEmptyString(value) {
  return isString(value) && value.length === 0;
}
__name(isEmptyString, "isEmptyString");
function isEmptyStringOrWhitespace(value) {
  return isEmptyString(value) || isWhitespaceString(value);
}
__name(isEmptyStringOrWhitespace, "isEmptyStringOrWhitespace");
function isEnumCase(value, targetEnum) {
  return Object.values(targetEnum).includes(value);
}
__name(isEnumCase, "isEnumCase");
function isError(value) {
  return getObjectType(value) === "Error";
}
__name(isError, "isError");
function isEvenInteger(value) {
  return isAbsoluteModule2(0)(value);
}
__name(isEvenInteger, "isEvenInteger");
function isFalsy(value) {
  return !value;
}
__name(isFalsy, "isFalsy");
function isFloat32Array(value) {
  return getObjectType(value) === "Float32Array";
}
__name(isFloat32Array, "isFloat32Array");
function isFloat64Array(value) {
  return getObjectType(value) === "Float64Array";
}
__name(isFloat64Array, "isFloat64Array");
function isFormData(value) {
  return getObjectType(value) === "FormData";
}
__name(isFormData, "isFormData");
function isFunction(value) {
  return typeof value === "function";
}
__name(isFunction, "isFunction");
function isGenerator(value) {
  return isIterable(value) && isFunction(value?.next) && isFunction(value?.throw);
}
__name(isGenerator, "isGenerator");
function isGeneratorFunction(value) {
  return getObjectType(value) === "GeneratorFunction";
}
__name(isGeneratorFunction, "isGeneratorFunction");
var NODE_TYPE_ELEMENT = 1;
var DOM_PROPERTIES_TO_CHECK = [
  "innerHTML",
  "ownerDocument",
  "style",
  "attributes",
  "nodeValue"
];
function isHtmlElement(value) {
  return isObject(value) && value.nodeType === NODE_TYPE_ELEMENT && isString(value.nodeName) && !isPlainObject(value) && DOM_PROPERTIES_TO_CHECK.every((property) => property in value);
}
__name(isHtmlElement, "isHtmlElement");
function isInfinite(value) {
  return value === Number.POSITIVE_INFINITY || value === Number.NEGATIVE_INFINITY;
}
__name(isInfinite, "isInfinite");
function isInRange(value, range) {
  if (isNumber(range)) {
    return value >= Math.min(0, range) && value <= Math.max(range, 0);
  }
  if (isArray(range) && range.length === 2) {
    return value >= Math.min(...range) && value <= Math.max(...range);
  }
  throw new TypeError(`Invalid range: ${JSON.stringify(range)}`);
}
__name(isInRange, "isInRange");
function isInt16Array(value) {
  return getObjectType(value) === "Int16Array";
}
__name(isInt16Array, "isInt16Array");
function isInt32Array(value) {
  return getObjectType(value) === "Int32Array";
}
__name(isInt32Array, "isInt32Array");
function isInt8Array(value) {
  return getObjectType(value) === "Int8Array";
}
__name(isInt8Array, "isInt8Array");
function isInteger(value) {
  return Number.isInteger(value);
}
__name(isInteger, "isInteger");
function isIterable(value) {
  return isFunction(value?.[Symbol.iterator]);
}
__name(isIterable, "isIterable");
function isMap(value) {
  return getObjectType(value) === "Map";
}
__name(isMap, "isMap");
function isNan(value) {
  return Number.isNaN(value);
}
__name(isNan, "isNan");
function isNativePromise(value) {
  return getObjectType(value) === "Promise";
}
__name(isNativePromise, "isNativePromise");
function isNegativeNumber(value) {
  return isNumber(value) && value < 0;
}
__name(isNegativeNumber, "isNegativeNumber");
function isNodeStream(value) {
  return isObject(value) && isFunction(value.pipe) && !isObservable(value);
}
__name(isNodeStream, "isNodeStream");
function isNonEmptyArray(value) {
  return isArray(value) && value.length > 0;
}
__name(isNonEmptyArray, "isNonEmptyArray");
function isNonEmptyMap(value) {
  return isMap(value) && value.size > 0;
}
__name(isNonEmptyMap, "isNonEmptyMap");
function isNonEmptyObject(value) {
  return isObject(value) && !isMap(value) && !isSet(value) && Object.keys(value).length > 0;
}
__name(isNonEmptyObject, "isNonEmptyObject");
function isNonEmptySet(value) {
  return isSet(value) && value.size > 0;
}
__name(isNonEmptySet, "isNonEmptySet");
function isNonEmptyString(value) {
  return isString(value) && value.length > 0;
}
__name(isNonEmptyString, "isNonEmptyString");
function isNonEmptyStringAndNotWhitespace(value) {
  return isString(value) && !isEmptyStringOrWhitespace(value);
}
__name(isNonEmptyStringAndNotWhitespace, "isNonEmptyStringAndNotWhitespace");
function isNull(value) {
  return value === null;
}
__name(isNull, "isNull");
function isNullOrUndefined(value) {
  return isNull(value) || isUndefined(value);
}
__name(isNullOrUndefined, "isNullOrUndefined");
function isNumber(value) {
  return typeof value === "number" && !Number.isNaN(value);
}
__name(isNumber, "isNumber");
function isNumericString(value) {
  return isString(value) && !isEmptyStringOrWhitespace(value) && !Number.isNaN(Number(value));
}
__name(isNumericString, "isNumericString");
function isObject(value) {
  return !isNull(value) && (typeof value === "object" || isFunction(value));
}
__name(isObject, "isObject");
function isObservable(value) {
  if (!value) {
    return false;
  }
  if (Symbol.observable !== void 0 && value === value[Symbol.observable]?.()) {
    return true;
  }
  if (value === value["@@observable"]?.()) {
    return true;
  }
  return false;
}
__name(isObservable, "isObservable");
function isOddInteger(value) {
  return isAbsoluteModule2(1)(value);
}
__name(isOddInteger, "isOddInteger");
function isPlainObject(value) {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return (prototype === null || prototype === Object.prototype || Object.getPrototypeOf(prototype) === null) && !(Symbol.toStringTag in value) && !(Symbol.iterator in value);
}
__name(isPlainObject, "isPlainObject");
function isPositiveNumber(value) {
  return isNumber(value) && value > 0;
}
__name(isPositiveNumber, "isPositiveNumber");
function isPrimitive(value) {
  return isNull(value) || isPrimitiveTypeName(typeof value);
}
__name(isPrimitive, "isPrimitive");
function isPromise(value) {
  return isNativePromise(value) || hasPromiseApi(value);
}
__name(isPromise, "isPromise");
function isPropertyKey(value) {
  return isAny([isString, isNumber, isSymbol], value);
}
__name(isPropertyKey, "isPropertyKey");
function isRegExp(value) {
  return getObjectType(value) === "RegExp";
}
__name(isRegExp, "isRegExp");
function isSafeInteger(value) {
  return Number.isSafeInteger(value);
}
__name(isSafeInteger, "isSafeInteger");
function isSet(value) {
  return getObjectType(value) === "Set";
}
__name(isSet, "isSet");
function isSharedArrayBuffer(value) {
  return getObjectType(value) === "SharedArrayBuffer";
}
__name(isSharedArrayBuffer, "isSharedArrayBuffer");
function isString(value) {
  return typeof value === "string";
}
__name(isString, "isString");
function isSymbol(value) {
  return typeof value === "symbol";
}
__name(isSymbol, "isSymbol");
function isTruthy(value) {
  return Boolean(value);
}
__name(isTruthy, "isTruthy");
function isTupleLike(value, guards) {
  if (isArray(guards) && isArray(value) && guards.length === value.length) {
    return guards.every((guard, index) => guard(value[index]));
  }
  return false;
}
__name(isTupleLike, "isTupleLike");
function isTypedArray(value) {
  return isTypedArrayName(getObjectType(value));
}
__name(isTypedArray, "isTypedArray");
function isUint16Array(value) {
  return getObjectType(value) === "Uint16Array";
}
__name(isUint16Array, "isUint16Array");
function isUint32Array(value) {
  return getObjectType(value) === "Uint32Array";
}
__name(isUint32Array, "isUint32Array");
function isUint8Array(value) {
  return getObjectType(value) === "Uint8Array";
}
__name(isUint8Array, "isUint8Array");
function isUint8ClampedArray(value) {
  return getObjectType(value) === "Uint8ClampedArray";
}
__name(isUint8ClampedArray, "isUint8ClampedArray");
function isUndefined(value) {
  return value === void 0;
}
__name(isUndefined, "isUndefined");
function isUrlInstance(value) {
  return getObjectType(value) === "URL";
}
__name(isUrlInstance, "isUrlInstance");
function isUrlSearchParams(value) {
  return getObjectType(value) === "URLSearchParams";
}
__name(isUrlSearchParams, "isUrlSearchParams");
function isUrlString(value) {
  if (!isString(value)) {
    return false;
  }
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}
__name(isUrlString, "isUrlString");
function isValidDate(value) {
  return isDate(value) && !isNan(Number(value));
}
__name(isValidDate, "isValidDate");
function isValidLength(value) {
  return isSafeInteger(value) && value >= 0;
}
__name(isValidLength, "isValidLength");
function isWeakMap(value) {
  return getObjectType(value) === "WeakMap";
}
__name(isWeakMap, "isWeakMap");
function isWeakRef(value) {
  return getObjectType(value) === "WeakRef";
}
__name(isWeakRef, "isWeakRef");
function isWeakSet(value) {
  return getObjectType(value) === "WeakSet";
}
__name(isWeakSet, "isWeakSet");
function isWhitespaceString(value) {
  return isString(value) && /^\s+$/.test(value);
}
__name(isWhitespaceString, "isWhitespaceString");
function predicateOnArray(method, predicate, values) {
  if (!isFunction(predicate)) {
    throw new TypeError(`Invalid predicate: ${JSON.stringify(predicate)}`);
  }
  if (values.length === 0) {
    throw new TypeError("Invalid number of values");
  }
  return method.call(values, predicate);
}
__name(predicateOnArray, "predicateOnArray");
function typeErrorMessage(description, value) {
  return `Expected value which is \`${description}\`, received value of type \`${is(value)}\`.`;
}
__name(typeErrorMessage, "typeErrorMessage");
function unique(values) {
  return Array.from(new Set(values));
}
__name(unique, "unique");
var andFormatter = new Intl.ListFormat("en", { style: "long", type: "conjunction" });
var orFormatter = new Intl.ListFormat("en", { style: "long", type: "disjunction" });
function typeErrorMessageMultipleValues(expectedType, values) {
  const uniqueExpectedTypes = unique((isArray(expectedType) ? expectedType : [expectedType]).map((value) => `\`${value}\``));
  const uniqueValueTypes = unique(values.map((value) => `\`${is(value)}\``));
  return `Expected values which are ${orFormatter.format(uniqueExpectedTypes)}. Received values of type${uniqueValueTypes.length > 1 ? "s" : ""} ${andFormatter.format(uniqueValueTypes)}.`;
}
__name(typeErrorMessageMultipleValues, "typeErrorMessageMultipleValues");
var assert = {
  all: assertAll,
  any: assertAny,
  optional: assertOptional,
  array: assertArray,
  arrayBuffer: assertArrayBuffer,
  arrayLike: assertArrayLike,
  asyncFunction: assertAsyncFunction,
  asyncGenerator: assertAsyncGenerator,
  asyncGeneratorFunction: assertAsyncGeneratorFunction,
  asyncIterable: assertAsyncIterable,
  bigint: assertBigint,
  bigInt64Array: assertBigInt64Array,
  bigUint64Array: assertBigUint64Array,
  blob: assertBlob,
  boolean: assertBoolean,
  boundFunction: assertBoundFunction,
  buffer: assertBuffer,
  class: assertClass,
  dataView: assertDataView,
  date: assertDate,
  directInstanceOf: assertDirectInstanceOf,
  emptyArray: assertEmptyArray,
  emptyMap: assertEmptyMap,
  emptyObject: assertEmptyObject,
  emptySet: assertEmptySet,
  emptyString: assertEmptyString,
  emptyStringOrWhitespace: assertEmptyStringOrWhitespace,
  enumCase: assertEnumCase,
  error: assertError,
  evenInteger: assertEvenInteger,
  falsy: assertFalsy,
  float32Array: assertFloat32Array,
  float64Array: assertFloat64Array,
  formData: assertFormData,
  function: assertFunction,
  generator: assertGenerator,
  generatorFunction: assertGeneratorFunction,
  htmlElement: assertHtmlElement,
  infinite: assertInfinite,
  inRange: assertInRange,
  int16Array: assertInt16Array,
  int32Array: assertInt32Array,
  int8Array: assertInt8Array,
  integer: assertInteger,
  iterable: assertIterable,
  map: assertMap,
  nan: assertNan,
  nativePromise: assertNativePromise,
  negativeNumber: assertNegativeNumber,
  nodeStream: assertNodeStream,
  nonEmptyArray: assertNonEmptyArray,
  nonEmptyMap: assertNonEmptyMap,
  nonEmptyObject: assertNonEmptyObject,
  nonEmptySet: assertNonEmptySet,
  nonEmptyString: assertNonEmptyString,
  nonEmptyStringAndNotWhitespace: assertNonEmptyStringAndNotWhitespace,
  null: assertNull,
  nullOrUndefined: assertNullOrUndefined,
  number: assertNumber,
  numericString: assertNumericString,
  object: assertObject,
  observable: assertObservable,
  oddInteger: assertOddInteger,
  plainObject: assertPlainObject,
  positiveNumber: assertPositiveNumber,
  primitive: assertPrimitive,
  promise: assertPromise,
  propertyKey: assertPropertyKey,
  regExp: assertRegExp,
  safeInteger: assertSafeInteger,
  set: assertSet,
  sharedArrayBuffer: assertSharedArrayBuffer,
  string: assertString,
  symbol: assertSymbol,
  truthy: assertTruthy,
  tupleLike: assertTupleLike,
  typedArray: assertTypedArray,
  uint16Array: assertUint16Array,
  uint32Array: assertUint32Array,
  uint8Array: assertUint8Array,
  uint8ClampedArray: assertUint8ClampedArray,
  undefined: assertUndefined,
  urlInstance: assertUrlInstance,
  urlSearchParams: assertUrlSearchParams,
  urlString: assertUrlString,
  validDate: assertValidDate,
  validLength: assertValidLength,
  weakMap: assertWeakMap,
  weakRef: assertWeakRef,
  weakSet: assertWeakSet,
  whitespaceString: assertWhitespaceString
};
var methodTypeMap = {
  isArray: "Array",
  isArrayBuffer: "ArrayBuffer",
  isArrayLike: "array-like",
  isAsyncFunction: "AsyncFunction",
  isAsyncGenerator: "AsyncGenerator",
  isAsyncGeneratorFunction: "AsyncGeneratorFunction",
  isAsyncIterable: "AsyncIterable",
  isBigint: "bigint",
  isBigInt64Array: "BigInt64Array",
  isBigUint64Array: "BigUint64Array",
  isBlob: "Blob",
  isBoolean: "boolean",
  isBoundFunction: "Function",
  isBuffer: "Buffer",
  isClass: "Class",
  isDataView: "DataView",
  isDate: "Date",
  isDirectInstanceOf: "T",
  isEmptyArray: "empty array",
  isEmptyMap: "empty map",
  isEmptyObject: "empty object",
  isEmptySet: "empty set",
  isEmptyString: "empty string",
  isEmptyStringOrWhitespace: "empty string or whitespace",
  isEnumCase: "EnumCase",
  isError: "Error",
  isEvenInteger: "even integer",
  isFalsy: "falsy",
  isFloat32Array: "Float32Array",
  isFloat64Array: "Float64Array",
  isFormData: "FormData",
  isFunction: "Function",
  isGenerator: "Generator",
  isGeneratorFunction: "GeneratorFunction",
  isHtmlElement: "HTMLElement",
  isInfinite: "infinite number",
  isInRange: "in range",
  isInt16Array: "Int16Array",
  isInt32Array: "Int32Array",
  isInt8Array: "Int8Array",
  isInteger: "integer",
  isIterable: "Iterable",
  isMap: "Map",
  isNan: "NaN",
  isNativePromise: "native Promise",
  isNegativeNumber: "negative number",
  isNodeStream: "Node.js Stream",
  isNonEmptyArray: "non-empty array",
  isNonEmptyMap: "non-empty map",
  isNonEmptyObject: "non-empty object",
  isNonEmptySet: "non-empty set",
  isNonEmptyString: "non-empty string",
  isNonEmptyStringAndNotWhitespace: "non-empty string and not whitespace",
  isNull: "null",
  isNullOrUndefined: "null or undefined",
  isNumber: "number",
  isNumericString: "string with a number",
  isObject: "Object",
  isObservable: "Observable",
  isOddInteger: "odd integer",
  isPlainObject: "plain object",
  isPositiveNumber: "positive number",
  isPrimitive: "primitive",
  isPromise: "Promise",
  isPropertyKey: "PropertyKey",
  isRegExp: "RegExp",
  isSafeInteger: "integer",
  isSet: "Set",
  isSharedArrayBuffer: "SharedArrayBuffer",
  isString: "string",
  isSymbol: "symbol",
  isTruthy: "truthy",
  isTupleLike: "tuple-like",
  isTypedArray: "TypedArray",
  isUint16Array: "Uint16Array",
  isUint32Array: "Uint32Array",
  isUint8Array: "Uint8Array",
  isUint8ClampedArray: "Uint8ClampedArray",
  isUndefined: "undefined",
  isUrlInstance: "URL",
  isUrlSearchParams: "URLSearchParams",
  isUrlString: "string with a URL",
  isValidDate: "valid Date",
  isValidLength: "valid length",
  isWeakMap: "WeakMap",
  isWeakRef: "WeakRef",
  isWeakSet: "WeakSet",
  isWhitespaceString: "whitespace string"
};
var isMethodNames = keysOf(methodTypeMap);
function isIsMethodName(value) {
  return isMethodNames.includes(value);
}
__name(isIsMethodName, "isIsMethodName");
function assertAll(predicate, ...values) {
  if (values.length === 0) {
    throw new TypeError("Invalid number of values");
  }
  if (!isAll(predicate, ...values)) {
    const predicateFunction = predicate;
    const expectedType = !Array.isArray(predicate) && isIsMethodName(predicateFunction.name) ? methodTypeMap[predicateFunction.name] : "predicate returns truthy for all values";
    throw new TypeError(typeErrorMessageMultipleValues(expectedType, values));
  }
}
__name(assertAll, "assertAll");
function assertAny(predicate, ...values) {
  if (values.length === 0) {
    throw new TypeError("Invalid number of values");
  }
  if (!isAny(predicate, ...values)) {
    const predicates2 = Array.isArray(predicate) ? predicate : [predicate];
    const expectedTypes = predicates2.map((singlePredicate) => isIsMethodName(singlePredicate.name) ? methodTypeMap[singlePredicate.name] : "predicate returns truthy for any value");
    throw new TypeError(typeErrorMessageMultipleValues(expectedTypes, values));
  }
}
__name(assertAny, "assertAny");
function assertOptional(value, assertion, message) {
  if (!isUndefined(value)) {
    assertion(value, message);
  }
}
__name(assertOptional, "assertOptional");
function assertArray(value, assertion, message) {
  if (!isArray(value)) {
    throw new TypeError(message ?? typeErrorMessage("Array", value));
  }
  if (assertion) {
    for (const element of value) {
      assertion(element, message);
    }
  }
}
__name(assertArray, "assertArray");
function assertArrayBuffer(value, message) {
  if (!isArrayBuffer(value)) {
    throw new TypeError(message ?? typeErrorMessage("ArrayBuffer", value));
  }
}
__name(assertArrayBuffer, "assertArrayBuffer");
function assertArrayLike(value, message) {
  if (!isArrayLike(value)) {
    throw new TypeError(message ?? typeErrorMessage("array-like", value));
  }
}
__name(assertArrayLike, "assertArrayLike");
function assertAsyncFunction(value, message) {
  if (!isAsyncFunction(value)) {
    throw new TypeError(message ?? typeErrorMessage("AsyncFunction", value));
  }
}
__name(assertAsyncFunction, "assertAsyncFunction");
function assertAsyncGenerator(value, message) {
  if (!isAsyncGenerator(value)) {
    throw new TypeError(message ?? typeErrorMessage("AsyncGenerator", value));
  }
}
__name(assertAsyncGenerator, "assertAsyncGenerator");
function assertAsyncGeneratorFunction(value, message) {
  if (!isAsyncGeneratorFunction(value)) {
    throw new TypeError(message ?? typeErrorMessage("AsyncGeneratorFunction", value));
  }
}
__name(assertAsyncGeneratorFunction, "assertAsyncGeneratorFunction");
function assertAsyncIterable(value, message) {
  if (!isAsyncIterable(value)) {
    throw new TypeError(message ?? typeErrorMessage("AsyncIterable", value));
  }
}
__name(assertAsyncIterable, "assertAsyncIterable");
function assertBigint(value, message) {
  if (!isBigint(value)) {
    throw new TypeError(message ?? typeErrorMessage("bigint", value));
  }
}
__name(assertBigint, "assertBigint");
function assertBigInt64Array(value, message) {
  if (!isBigInt64Array(value)) {
    throw new TypeError(message ?? typeErrorMessage("BigInt64Array", value));
  }
}
__name(assertBigInt64Array, "assertBigInt64Array");
function assertBigUint64Array(value, message) {
  if (!isBigUint64Array(value)) {
    throw new TypeError(message ?? typeErrorMessage("BigUint64Array", value));
  }
}
__name(assertBigUint64Array, "assertBigUint64Array");
function assertBlob(value, message) {
  if (!isBlob(value)) {
    throw new TypeError(message ?? typeErrorMessage("Blob", value));
  }
}
__name(assertBlob, "assertBlob");
function assertBoolean(value, message) {
  if (!isBoolean(value)) {
    throw new TypeError(message ?? typeErrorMessage("boolean", value));
  }
}
__name(assertBoolean, "assertBoolean");
function assertBoundFunction(value, message) {
  if (!isBoundFunction(value)) {
    throw new TypeError(message ?? typeErrorMessage("Function", value));
  }
}
__name(assertBoundFunction, "assertBoundFunction");
function assertBuffer(value, message) {
  if (!isBuffer(value)) {
    throw new TypeError(message ?? typeErrorMessage("Buffer", value));
  }
}
__name(assertBuffer, "assertBuffer");
function assertClass(value, message) {
  if (!isClass(value)) {
    throw new TypeError(message ?? typeErrorMessage("Class", value));
  }
}
__name(assertClass, "assertClass");
function assertDataView(value, message) {
  if (!isDataView(value)) {
    throw new TypeError(message ?? typeErrorMessage("DataView", value));
  }
}
__name(assertDataView, "assertDataView");
function assertDate(value, message) {
  if (!isDate(value)) {
    throw new TypeError(message ?? typeErrorMessage("Date", value));
  }
}
__name(assertDate, "assertDate");
function assertDirectInstanceOf(instance, class_, message) {
  if (!isDirectInstanceOf(instance, class_)) {
    throw new TypeError(message ?? typeErrorMessage("T", instance));
  }
}
__name(assertDirectInstanceOf, "assertDirectInstanceOf");
function assertEmptyArray(value, message) {
  if (!isEmptyArray(value)) {
    throw new TypeError(message ?? typeErrorMessage("empty array", value));
  }
}
__name(assertEmptyArray, "assertEmptyArray");
function assertEmptyMap(value, message) {
  if (!isEmptyMap(value)) {
    throw new TypeError(message ?? typeErrorMessage("empty map", value));
  }
}
__name(assertEmptyMap, "assertEmptyMap");
function assertEmptyObject(value, message) {
  if (!isEmptyObject(value)) {
    throw new TypeError(message ?? typeErrorMessage("empty object", value));
  }
}
__name(assertEmptyObject, "assertEmptyObject");
function assertEmptySet(value, message) {
  if (!isEmptySet(value)) {
    throw new TypeError(message ?? typeErrorMessage("empty set", value));
  }
}
__name(assertEmptySet, "assertEmptySet");
function assertEmptyString(value, message) {
  if (!isEmptyString(value)) {
    throw new TypeError(message ?? typeErrorMessage("empty string", value));
  }
}
__name(assertEmptyString, "assertEmptyString");
function assertEmptyStringOrWhitespace(value, message) {
  if (!isEmptyStringOrWhitespace(value)) {
    throw new TypeError(message ?? typeErrorMessage("empty string or whitespace", value));
  }
}
__name(assertEmptyStringOrWhitespace, "assertEmptyStringOrWhitespace");
function assertEnumCase(value, targetEnum, message) {
  if (!isEnumCase(value, targetEnum)) {
    throw new TypeError(message ?? typeErrorMessage("EnumCase", value));
  }
}
__name(assertEnumCase, "assertEnumCase");
function assertError(value, message) {
  if (!isError(value)) {
    throw new TypeError(message ?? typeErrorMessage("Error", value));
  }
}
__name(assertError, "assertError");
function assertEvenInteger(value, message) {
  if (!isEvenInteger(value)) {
    throw new TypeError(message ?? typeErrorMessage("even integer", value));
  }
}
__name(assertEvenInteger, "assertEvenInteger");
function assertFalsy(value, message) {
  if (!isFalsy(value)) {
    throw new TypeError(message ?? typeErrorMessage("falsy", value));
  }
}
__name(assertFalsy, "assertFalsy");
function assertFloat32Array(value, message) {
  if (!isFloat32Array(value)) {
    throw new TypeError(message ?? typeErrorMessage("Float32Array", value));
  }
}
__name(assertFloat32Array, "assertFloat32Array");
function assertFloat64Array(value, message) {
  if (!isFloat64Array(value)) {
    throw new TypeError(message ?? typeErrorMessage("Float64Array", value));
  }
}
__name(assertFloat64Array, "assertFloat64Array");
function assertFormData(value, message) {
  if (!isFormData(value)) {
    throw new TypeError(message ?? typeErrorMessage("FormData", value));
  }
}
__name(assertFormData, "assertFormData");
function assertFunction(value, message) {
  if (!isFunction(value)) {
    throw new TypeError(message ?? typeErrorMessage("Function", value));
  }
}
__name(assertFunction, "assertFunction");
function assertGenerator(value, message) {
  if (!isGenerator(value)) {
    throw new TypeError(message ?? typeErrorMessage("Generator", value));
  }
}
__name(assertGenerator, "assertGenerator");
function assertGeneratorFunction(value, message) {
  if (!isGeneratorFunction(value)) {
    throw new TypeError(message ?? typeErrorMessage("GeneratorFunction", value));
  }
}
__name(assertGeneratorFunction, "assertGeneratorFunction");
function assertHtmlElement(value, message) {
  if (!isHtmlElement(value)) {
    throw new TypeError(message ?? typeErrorMessage("HTMLElement", value));
  }
}
__name(assertHtmlElement, "assertHtmlElement");
function assertInfinite(value, message) {
  if (!isInfinite(value)) {
    throw new TypeError(message ?? typeErrorMessage("infinite number", value));
  }
}
__name(assertInfinite, "assertInfinite");
function assertInRange(value, range, message) {
  if (!isInRange(value, range)) {
    throw new TypeError(message ?? typeErrorMessage("in range", value));
  }
}
__name(assertInRange, "assertInRange");
function assertInt16Array(value, message) {
  if (!isInt16Array(value)) {
    throw new TypeError(message ?? typeErrorMessage("Int16Array", value));
  }
}
__name(assertInt16Array, "assertInt16Array");
function assertInt32Array(value, message) {
  if (!isInt32Array(value)) {
    throw new TypeError(message ?? typeErrorMessage("Int32Array", value));
  }
}
__name(assertInt32Array, "assertInt32Array");
function assertInt8Array(value, message) {
  if (!isInt8Array(value)) {
    throw new TypeError(message ?? typeErrorMessage("Int8Array", value));
  }
}
__name(assertInt8Array, "assertInt8Array");
function assertInteger(value, message) {
  if (!isInteger(value)) {
    throw new TypeError(message ?? typeErrorMessage("integer", value));
  }
}
__name(assertInteger, "assertInteger");
function assertIterable(value, message) {
  if (!isIterable(value)) {
    throw new TypeError(message ?? typeErrorMessage("Iterable", value));
  }
}
__name(assertIterable, "assertIterable");
function assertMap(value, message) {
  if (!isMap(value)) {
    throw new TypeError(message ?? typeErrorMessage("Map", value));
  }
}
__name(assertMap, "assertMap");
function assertNan(value, message) {
  if (!isNan(value)) {
    throw new TypeError(message ?? typeErrorMessage("NaN", value));
  }
}
__name(assertNan, "assertNan");
function assertNativePromise(value, message) {
  if (!isNativePromise(value)) {
    throw new TypeError(message ?? typeErrorMessage("native Promise", value));
  }
}
__name(assertNativePromise, "assertNativePromise");
function assertNegativeNumber(value, message) {
  if (!isNegativeNumber(value)) {
    throw new TypeError(message ?? typeErrorMessage("negative number", value));
  }
}
__name(assertNegativeNumber, "assertNegativeNumber");
function assertNodeStream(value, message) {
  if (!isNodeStream(value)) {
    throw new TypeError(message ?? typeErrorMessage("Node.js Stream", value));
  }
}
__name(assertNodeStream, "assertNodeStream");
function assertNonEmptyArray(value, message) {
  if (!isNonEmptyArray(value)) {
    throw new TypeError(message ?? typeErrorMessage("non-empty array", value));
  }
}
__name(assertNonEmptyArray, "assertNonEmptyArray");
function assertNonEmptyMap(value, message) {
  if (!isNonEmptyMap(value)) {
    throw new TypeError(message ?? typeErrorMessage("non-empty map", value));
  }
}
__name(assertNonEmptyMap, "assertNonEmptyMap");
function assertNonEmptyObject(value, message) {
  if (!isNonEmptyObject(value)) {
    throw new TypeError(message ?? typeErrorMessage("non-empty object", value));
  }
}
__name(assertNonEmptyObject, "assertNonEmptyObject");
function assertNonEmptySet(value, message) {
  if (!isNonEmptySet(value)) {
    throw new TypeError(message ?? typeErrorMessage("non-empty set", value));
  }
}
__name(assertNonEmptySet, "assertNonEmptySet");
function assertNonEmptyString(value, message) {
  if (!isNonEmptyString(value)) {
    throw new TypeError(message ?? typeErrorMessage("non-empty string", value));
  }
}
__name(assertNonEmptyString, "assertNonEmptyString");
function assertNonEmptyStringAndNotWhitespace(value, message) {
  if (!isNonEmptyStringAndNotWhitespace(value)) {
    throw new TypeError(message ?? typeErrorMessage("non-empty string and not whitespace", value));
  }
}
__name(assertNonEmptyStringAndNotWhitespace, "assertNonEmptyStringAndNotWhitespace");
function assertNull(value, message) {
  if (!isNull(value)) {
    throw new TypeError(message ?? typeErrorMessage("null", value));
  }
}
__name(assertNull, "assertNull");
function assertNullOrUndefined(value, message) {
  if (!isNullOrUndefined(value)) {
    throw new TypeError(message ?? typeErrorMessage("null or undefined", value));
  }
}
__name(assertNullOrUndefined, "assertNullOrUndefined");
function assertNumber(value, message) {
  if (!isNumber(value)) {
    throw new TypeError(message ?? typeErrorMessage("number", value));
  }
}
__name(assertNumber, "assertNumber");
function assertNumericString(value, message) {
  if (!isNumericString(value)) {
    throw new TypeError(message ?? typeErrorMessage("string with a number", value));
  }
}
__name(assertNumericString, "assertNumericString");
function assertObject(value, message) {
  if (!isObject(value)) {
    throw new TypeError(message ?? typeErrorMessage("Object", value));
  }
}
__name(assertObject, "assertObject");
function assertObservable(value, message) {
  if (!isObservable(value)) {
    throw new TypeError(message ?? typeErrorMessage("Observable", value));
  }
}
__name(assertObservable, "assertObservable");
function assertOddInteger(value, message) {
  if (!isOddInteger(value)) {
    throw new TypeError(message ?? typeErrorMessage("odd integer", value));
  }
}
__name(assertOddInteger, "assertOddInteger");
function assertPlainObject(value, message) {
  if (!isPlainObject(value)) {
    throw new TypeError(message ?? typeErrorMessage("plain object", value));
  }
}
__name(assertPlainObject, "assertPlainObject");
function assertPositiveNumber(value, message) {
  if (!isPositiveNumber(value)) {
    throw new TypeError(message ?? typeErrorMessage("positive number", value));
  }
}
__name(assertPositiveNumber, "assertPositiveNumber");
function assertPrimitive(value, message) {
  if (!isPrimitive(value)) {
    throw new TypeError(message ?? typeErrorMessage("primitive", value));
  }
}
__name(assertPrimitive, "assertPrimitive");
function assertPromise(value, message) {
  if (!isPromise(value)) {
    throw new TypeError(message ?? typeErrorMessage("Promise", value));
  }
}
__name(assertPromise, "assertPromise");
function assertPropertyKey(value, message) {
  if (!isPropertyKey(value)) {
    throw new TypeError(message ?? typeErrorMessage("PropertyKey", value));
  }
}
__name(assertPropertyKey, "assertPropertyKey");
function assertRegExp(value, message) {
  if (!isRegExp(value)) {
    throw new TypeError(message ?? typeErrorMessage("RegExp", value));
  }
}
__name(assertRegExp, "assertRegExp");
function assertSafeInteger(value, message) {
  if (!isSafeInteger(value)) {
    throw new TypeError(message ?? typeErrorMessage("integer", value));
  }
}
__name(assertSafeInteger, "assertSafeInteger");
function assertSet(value, message) {
  if (!isSet(value)) {
    throw new TypeError(message ?? typeErrorMessage("Set", value));
  }
}
__name(assertSet, "assertSet");
function assertSharedArrayBuffer(value, message) {
  if (!isSharedArrayBuffer(value)) {
    throw new TypeError(message ?? typeErrorMessage("SharedArrayBuffer", value));
  }
}
__name(assertSharedArrayBuffer, "assertSharedArrayBuffer");
function assertString(value, message) {
  if (!isString(value)) {
    throw new TypeError(message ?? typeErrorMessage("string", value));
  }
}
__name(assertString, "assertString");
function assertSymbol(value, message) {
  if (!isSymbol(value)) {
    throw new TypeError(message ?? typeErrorMessage("symbol", value));
  }
}
__name(assertSymbol, "assertSymbol");
function assertTruthy(value, message) {
  if (!isTruthy(value)) {
    throw new TypeError(message ?? typeErrorMessage("truthy", value));
  }
}
__name(assertTruthy, "assertTruthy");
function assertTupleLike(value, guards, message) {
  if (!isTupleLike(value, guards)) {
    throw new TypeError(message ?? typeErrorMessage("tuple-like", value));
  }
}
__name(assertTupleLike, "assertTupleLike");
function assertTypedArray(value, message) {
  if (!isTypedArray(value)) {
    throw new TypeError(message ?? typeErrorMessage("TypedArray", value));
  }
}
__name(assertTypedArray, "assertTypedArray");
function assertUint16Array(value, message) {
  if (!isUint16Array(value)) {
    throw new TypeError(message ?? typeErrorMessage("Uint16Array", value));
  }
}
__name(assertUint16Array, "assertUint16Array");
function assertUint32Array(value, message) {
  if (!isUint32Array(value)) {
    throw new TypeError(message ?? typeErrorMessage("Uint32Array", value));
  }
}
__name(assertUint32Array, "assertUint32Array");
function assertUint8Array(value, message) {
  if (!isUint8Array(value)) {
    throw new TypeError(message ?? typeErrorMessage("Uint8Array", value));
  }
}
__name(assertUint8Array, "assertUint8Array");
function assertUint8ClampedArray(value, message) {
  if (!isUint8ClampedArray(value)) {
    throw new TypeError(message ?? typeErrorMessage("Uint8ClampedArray", value));
  }
}
__name(assertUint8ClampedArray, "assertUint8ClampedArray");
function assertUndefined(value, message) {
  if (!isUndefined(value)) {
    throw new TypeError(message ?? typeErrorMessage("undefined", value));
  }
}
__name(assertUndefined, "assertUndefined");
function assertUrlInstance(value, message) {
  if (!isUrlInstance(value)) {
    throw new TypeError(message ?? typeErrorMessage("URL", value));
  }
}
__name(assertUrlInstance, "assertUrlInstance");
function assertUrlSearchParams(value, message) {
  if (!isUrlSearchParams(value)) {
    throw new TypeError(message ?? typeErrorMessage("URLSearchParams", value));
  }
}
__name(assertUrlSearchParams, "assertUrlSearchParams");
function assertUrlString(value, message) {
  if (!isUrlString(value)) {
    throw new TypeError(message ?? typeErrorMessage("string with a URL", value));
  }
}
__name(assertUrlString, "assertUrlString");
function assertValidDate(value, message) {
  if (!isValidDate(value)) {
    throw new TypeError(message ?? typeErrorMessage("valid Date", value));
  }
}
__name(assertValidDate, "assertValidDate");
function assertValidLength(value, message) {
  if (!isValidLength(value)) {
    throw new TypeError(message ?? typeErrorMessage("valid length", value));
  }
}
__name(assertValidLength, "assertValidLength");
function assertWeakMap(value, message) {
  if (!isWeakMap(value)) {
    throw new TypeError(message ?? typeErrorMessage("WeakMap", value));
  }
}
__name(assertWeakMap, "assertWeakMap");
function assertWeakRef(value, message) {
  if (!isWeakRef(value)) {
    throw new TypeError(message ?? typeErrorMessage("WeakRef", value));
  }
}
__name(assertWeakRef, "assertWeakRef");
function assertWeakSet(value, message) {
  if (!isWeakSet(value)) {
    throw new TypeError(message ?? typeErrorMessage("WeakSet", value));
  }
}
__name(assertWeakSet, "assertWeakSet");
function assertWhitespaceString(value, message) {
  if (!isWhitespaceString(value)) {
    throw new TypeError(message ?? typeErrorMessage("whitespace string", value));
  }
}
__name(assertWhitespaceString, "assertWhitespaceString");
var distribution_default = is;

// node_modules/got/dist/source/as-promise/index.js
var import_node_events4 = require("node:events");

// node_modules/p-cancelable/index.js
var CancelError = class extends Error {
  static {
    __name(this, "CancelError");
  }
  constructor(reason) {
    super(reason || "Promise was canceled");
    this.name = "CancelError";
  }
  get isCanceled() {
    return true;
  }
};
var promiseState = Object.freeze({
  pending: /* @__PURE__ */ Symbol("pending"),
  canceled: /* @__PURE__ */ Symbol("canceled"),
  resolved: /* @__PURE__ */ Symbol("resolved"),
  rejected: /* @__PURE__ */ Symbol("rejected")
});
var PCancelable = class _PCancelable {
  static {
    __name(this, "PCancelable");
  }
  static fn(userFunction) {
    return (...arguments_) => new _PCancelable((resolve, reject, onCancel) => {
      arguments_.push(onCancel);
      userFunction(...arguments_).then(resolve, reject);
    });
  }
  #cancelHandlers = [];
  #rejectOnCancel = true;
  #state = promiseState.pending;
  #promise;
  #reject;
  constructor(executor) {
    this.#promise = new Promise((resolve, reject) => {
      this.#reject = reject;
      const onResolve = /* @__PURE__ */ __name((value) => {
        if (this.#state !== promiseState.canceled || !onCancel.shouldReject) {
          resolve(value);
          this.#setState(promiseState.resolved);
        }
      }, "onResolve");
      const onReject = /* @__PURE__ */ __name((error) => {
        if (this.#state !== promiseState.canceled || !onCancel.shouldReject) {
          reject(error);
          this.#setState(promiseState.rejected);
        }
      }, "onReject");
      const onCancel = /* @__PURE__ */ __name((handler) => {
        if (this.#state !== promiseState.pending) {
          throw new Error(`The \`onCancel\` handler was attached after the promise ${this.#state.description}.`);
        }
        this.#cancelHandlers.push(handler);
      }, "onCancel");
      Object.defineProperties(onCancel, {
        shouldReject: {
          get: /* @__PURE__ */ __name(() => this.#rejectOnCancel, "get"),
          set: /* @__PURE__ */ __name((boolean) => {
            this.#rejectOnCancel = boolean;
          }, "set")
        }
      });
      executor(onResolve, onReject, onCancel);
    });
  }
  // eslint-disable-next-line unicorn/no-thenable
  then(onFulfilled, onRejected) {
    return this.#promise.then(onFulfilled, onRejected);
  }
  catch(onRejected) {
    return this.#promise.catch(onRejected);
  }
  finally(onFinally) {
    return this.#promise.finally(onFinally);
  }
  cancel(reason) {
    if (this.#state !== promiseState.pending) {
      return;
    }
    this.#setState(promiseState.canceled);
    if (this.#cancelHandlers.length > 0) {
      try {
        for (const handler of this.#cancelHandlers) {
          handler();
        }
      } catch (error) {
        this.#reject(error);
        return;
      }
    }
    if (this.#rejectOnCancel) {
      this.#reject(new CancelError(reason));
    }
  }
  get isCanceled() {
    return this.#state === promiseState.canceled;
  }
  #setState(state) {
    if (this.#state === promiseState.pending) {
      this.#state = state;
    }
  }
};
Object.setPrototypeOf(PCancelable.prototype, Promise.prototype);

// node_modules/got/dist/source/core/errors.js
function isRequest(x) {
  return distribution_default.object(x) && "_onResponse" in x;
}
__name(isRequest, "isRequest");
var RequestError = class extends Error {
  static {
    __name(this, "RequestError");
  }
  name = "RequestError";
  code = "ERR_GOT_REQUEST_ERROR";
  input;
  stack;
  response;
  request;
  timings;
  constructor(message, error, self2) {
    super(message, { cause: error });
    Error.captureStackTrace(this, this.constructor);
    if (error.code) {
      this.code = error.code;
    }
    this.input = error.input;
    if (isRequest(self2)) {
      Object.defineProperty(this, "request", {
        enumerable: false,
        value: self2
      });
      Object.defineProperty(this, "response", {
        enumerable: false,
        value: self2.response
      });
      this.options = self2.options;
    } else {
      this.options = self2;
    }
    this.timings = this.request?.timings;
    if (distribution_default.string(error.stack) && distribution_default.string(this.stack)) {
      const indexOfMessage = this.stack.indexOf(this.message) + this.message.length;
      const thisStackTrace = this.stack.slice(indexOfMessage).split("\n").reverse();
      const errorStackTrace = error.stack.slice(error.stack.indexOf(error.message) + error.message.length).split("\n").reverse();
      while (errorStackTrace.length > 0 && errorStackTrace[0] === thisStackTrace[0]) {
        thisStackTrace.shift();
      }
      this.stack = `${this.stack.slice(0, indexOfMessage)}${thisStackTrace.reverse().join("\n")}${errorStackTrace.reverse().join("\n")}`;
    }
  }
};
var MaxRedirectsError = class extends RequestError {
  static {
    __name(this, "MaxRedirectsError");
  }
  name = "MaxRedirectsError";
  code = "ERR_TOO_MANY_REDIRECTS";
  constructor(request) {
    super(`Redirected ${request.options.maxRedirects} times. Aborting.`, {}, request);
  }
};
var HTTPError = class extends RequestError {
  static {
    __name(this, "HTTPError");
  }
  name = "HTTPError";
  code = "ERR_NON_2XX_3XX_RESPONSE";
  constructor(response) {
    super(`Request failed with status code ${response.statusCode} (${response.statusMessage}): ${response.request.options.method} ${response.request.options.url.toString()}`, {}, response.request);
  }
};
var CacheError = class extends RequestError {
  static {
    __name(this, "CacheError");
  }
  name = "CacheError";
  constructor(error, request) {
    super(error.message, error, request);
    if (this.code === "ERR_GOT_REQUEST_ERROR") {
      this.code = "ERR_CACHE_ACCESS";
    }
  }
};
var UploadError = class extends RequestError {
  static {
    __name(this, "UploadError");
  }
  name = "UploadError";
  constructor(error, request) {
    super(error.message, error, request);
    if (this.code === "ERR_GOT_REQUEST_ERROR") {
      this.code = "ERR_UPLOAD";
    }
  }
};
var TimeoutError = class extends RequestError {
  static {
    __name(this, "TimeoutError");
  }
  name = "TimeoutError";
  timings;
  event;
  constructor(error, timings, request) {
    super(error.message, error, request);
    this.event = error.event;
    this.timings = timings;
  }
};
var ReadError = class extends RequestError {
  static {
    __name(this, "ReadError");
  }
  name = "ReadError";
  constructor(error, request) {
    super(error.message, error, request);
    if (this.code === "ERR_GOT_REQUEST_ERROR") {
      this.code = "ERR_READING_RESPONSE_STREAM";
    }
  }
};
var RetryError = class extends RequestError {
  static {
    __name(this, "RetryError");
  }
  name = "RetryError";
  code = "ERR_RETRYING";
  constructor(request) {
    super("Retrying", {}, request);
  }
};
var AbortError = class extends RequestError {
  static {
    __name(this, "AbortError");
  }
  name = "AbortError";
  code = "ERR_ABORTED";
  constructor(request) {
    super("This operation was aborted.", {}, request);
  }
};

// node_modules/got/dist/source/core/index.js
var import_node_process2 = __toESM(require("node:process"), 1);
var import_node_buffer = require("node:buffer");
var import_node_stream4 = require("node:stream");
var import_node_http2 = __toESM(require("node:http"), 1);

// node_modules/byte-counter/utilities.js
var textEncoder = new TextEncoder();
function byteLength(data) {
  if (typeof data === "string") {
    return textEncoder.encode(data).byteLength;
  }
  if (ArrayBuffer.isView(data) || data instanceof ArrayBuffer || data instanceof SharedArrayBuffer) {
    return data.byteLength;
  }
  return 0;
}
__name(byteLength, "byteLength");

// node_modules/cacheable-request/dist/index.js
var import_node_crypto = __toESM(require("node:crypto"), 1);
var import_node_events2 = __toESM(require("node:events"), 1);
var import_node_stream2 = __toESM(require("node:stream"), 1);
var import_node_url = __toESM(require("node:url"), 1);

// node_modules/get-stream/source/index.js
var import_node_events = require("node:events");
var import_promises = require("node:stream/promises");

// node_modules/is-stream/index.js
function isStream(stream2, { checkOpen = true } = {}) {
  return stream2 !== null && typeof stream2 === "object" && (stream2.writable || stream2.readable || !checkOpen || stream2.writable === void 0 && stream2.readable === void 0) && typeof stream2.pipe === "function";
}
__name(isStream, "isStream");
function isReadableStream(stream2, { checkOpen = true } = {}) {
  return isStream(stream2, { checkOpen }) && (stream2.readable || !checkOpen) && typeof stream2.read === "function" && typeof stream2.readable === "boolean" && typeof stream2.readableObjectMode === "boolean" && typeof stream2.destroy === "function" && typeof stream2.destroyed === "boolean";
}
__name(isReadableStream, "isReadableStream");

// node_modules/@sec-ant/readable-stream/dist/ponyfill/asyncIterator.js
var a = Object.getPrototypeOf(
  Object.getPrototypeOf(
    /* istanbul ignore next */
    async function* () {
    }
  ).prototype
);
var c = class {
  static {
    __name(this, "c");
  }
  #t;
  #n;
  #r = false;
  #e = void 0;
  constructor(e, t) {
    this.#t = e, this.#n = t;
  }
  next() {
    const e = /* @__PURE__ */ __name(() => this.#s(), "e");
    return this.#e = this.#e ? this.#e.then(e, e) : e(), this.#e;
  }
  return(e) {
    const t = /* @__PURE__ */ __name(() => this.#i(e), "t");
    return this.#e ? this.#e.then(t, t) : t();
  }
  async #s() {
    if (this.#r)
      return {
        done: true,
        value: void 0
      };
    let e;
    try {
      e = await this.#t.read();
    } catch (t) {
      throw this.#e = void 0, this.#r = true, this.#t.releaseLock(), t;
    }
    return e.done && (this.#e = void 0, this.#r = true, this.#t.releaseLock()), e;
  }
  async #i(e) {
    if (this.#r)
      return {
        done: true,
        value: e
      };
    if (this.#r = true, !this.#n) {
      const t = this.#t.cancel(e);
      return this.#t.releaseLock(), await t, {
        done: true,
        value: e
      };
    }
    return this.#t.releaseLock(), {
      done: true,
      value: e
    };
  }
};
var n = /* @__PURE__ */ Symbol();
function i() {
  return this[n].next();
}
__name(i, "i");
Object.defineProperty(i, "name", { value: "next" });
function o(r) {
  return this[n].return(r);
}
__name(o, "o");
Object.defineProperty(o, "name", { value: "return" });
var u = Object.create(a, {
  next: {
    enumerable: true,
    configurable: true,
    writable: true,
    value: i
  },
  return: {
    enumerable: true,
    configurable: true,
    writable: true,
    value: o
  }
});
function h({ preventCancel: r = false } = {}) {
  const e = this.getReader(), t = new c(
    e,
    r
  ), s = Object.create(u);
  return s[n] = t, s;
}
__name(h, "h");

// node_modules/get-stream/source/stream.js
var getAsyncIterable = /* @__PURE__ */ __name((stream2) => {
  if (isReadableStream(stream2, { checkOpen: false }) && nodeImports.on !== void 0) {
    return getStreamIterable(stream2);
  }
  if (typeof stream2?.[Symbol.asyncIterator] === "function") {
    return stream2;
  }
  if (toString.call(stream2) === "[object ReadableStream]") {
    return h.call(stream2);
  }
  throw new TypeError("The first argument must be a Readable, a ReadableStream, or an async iterable.");
}, "getAsyncIterable");
var { toString } = Object.prototype;
var getStreamIterable = /* @__PURE__ */ __name(async function* (stream2) {
  const controller = new AbortController();
  const state = {};
  handleStreamEnd(stream2, controller, state);
  try {
    for await (const [chunk2] of nodeImports.on(stream2, "data", { signal: controller.signal })) {
      yield chunk2;
    }
  } catch (error) {
    if (state.error !== void 0) {
      throw state.error;
    } else if (!controller.signal.aborted) {
      throw error;
    }
  } finally {
    stream2.destroy();
  }
}, "getStreamIterable");
var handleStreamEnd = /* @__PURE__ */ __name(async (stream2, controller, state) => {
  try {
    await nodeImports.finished(stream2, {
      cleanup: true,
      readable: true,
      writable: false,
      error: false
    });
  } catch (error) {
    state.error = error;
  } finally {
    controller.abort();
  }
}, "handleStreamEnd");
var nodeImports = {};

// node_modules/get-stream/source/contents.js
var getStreamContents = /* @__PURE__ */ __name(async (stream2, { init: init3, convertChunk, getSize, truncateChunk, addChunk, getFinalChunk, finalize }, { maxBuffer = Number.POSITIVE_INFINITY } = {}) => {
  const asyncIterable = getAsyncIterable(stream2);
  const state = init3();
  state.length = 0;
  try {
    for await (const chunk2 of asyncIterable) {
      const chunkType = getChunkType(chunk2);
      const convertedChunk = convertChunk[chunkType](chunk2, state);
      appendChunk({
        convertedChunk,
        state,
        getSize,
        truncateChunk,
        addChunk,
        maxBuffer
      });
    }
    appendFinalChunk({
      state,
      convertChunk,
      getSize,
      truncateChunk,
      addChunk,
      getFinalChunk,
      maxBuffer
    });
    return finalize(state);
  } catch (error) {
    const normalizedError = typeof error === "object" && error !== null ? error : new Error(error);
    normalizedError.bufferedData = finalize(state);
    throw normalizedError;
  }
}, "getStreamContents");
var appendFinalChunk = /* @__PURE__ */ __name(({ state, getSize, truncateChunk, addChunk, getFinalChunk, maxBuffer }) => {
  const convertedChunk = getFinalChunk(state);
  if (convertedChunk !== void 0) {
    appendChunk({
      convertedChunk,
      state,
      getSize,
      truncateChunk,
      addChunk,
      maxBuffer
    });
  }
}, "appendFinalChunk");
var appendChunk = /* @__PURE__ */ __name(({ convertedChunk, state, getSize, truncateChunk, addChunk, maxBuffer }) => {
  const chunkSize = getSize(convertedChunk);
  const newLength = state.length + chunkSize;
  if (newLength <= maxBuffer) {
    addNewChunk(convertedChunk, state, addChunk, newLength);
    return;
  }
  const truncatedChunk = truncateChunk(convertedChunk, maxBuffer - state.length);
  if (truncatedChunk !== void 0) {
    addNewChunk(truncatedChunk, state, addChunk, maxBuffer);
  }
  throw new MaxBufferError();
}, "appendChunk");
var addNewChunk = /* @__PURE__ */ __name((convertedChunk, state, addChunk, newLength) => {
  state.contents = addChunk(convertedChunk, state, newLength);
  state.length = newLength;
}, "addNewChunk");
var getChunkType = /* @__PURE__ */ __name((chunk2) => {
  const typeOfChunk = typeof chunk2;
  if (typeOfChunk === "string") {
    return "string";
  }
  if (typeOfChunk !== "object" || chunk2 === null) {
    return "others";
  }
  if (globalThis.Buffer?.isBuffer(chunk2)) {
    return "buffer";
  }
  const prototypeName = objectToString.call(chunk2);
  if (prototypeName === "[object ArrayBuffer]") {
    return "arrayBuffer";
  }
  if (prototypeName === "[object DataView]") {
    return "dataView";
  }
  if (Number.isInteger(chunk2.byteLength) && Number.isInteger(chunk2.byteOffset) && objectToString.call(chunk2.buffer) === "[object ArrayBuffer]") {
    return "typedArray";
  }
  return "others";
}, "getChunkType");
var { toString: objectToString } = Object.prototype;
var MaxBufferError = class extends Error {
  static {
    __name(this, "MaxBufferError");
  }
  name = "MaxBufferError";
  constructor() {
    super("maxBuffer exceeded");
  }
};

// node_modules/get-stream/source/utils.js
var noop = /* @__PURE__ */ __name(() => void 0, "noop");
var throwObjectStream = /* @__PURE__ */ __name((chunk2) => {
  throw new Error(`Streams in object mode are not supported: ${String(chunk2)}`);
}, "throwObjectStream");
var getLengthProperty = /* @__PURE__ */ __name((convertedChunk) => convertedChunk.length, "getLengthProperty");

// node_modules/get-stream/source/array-buffer.js
async function getStreamAsArrayBuffer(stream2, options) {
  return getStreamContents(stream2, arrayBufferMethods, options);
}
__name(getStreamAsArrayBuffer, "getStreamAsArrayBuffer");
var initArrayBuffer = /* @__PURE__ */ __name(() => ({ contents: new ArrayBuffer(0) }), "initArrayBuffer");
var useTextEncoder = /* @__PURE__ */ __name((chunk2) => textEncoder2.encode(chunk2), "useTextEncoder");
var textEncoder2 = new TextEncoder();
var useUint8Array = /* @__PURE__ */ __name((chunk2) => new Uint8Array(chunk2), "useUint8Array");
var useUint8ArrayWithOffset = /* @__PURE__ */ __name((chunk2) => new Uint8Array(chunk2.buffer, chunk2.byteOffset, chunk2.byteLength), "useUint8ArrayWithOffset");
var truncateArrayBufferChunk = /* @__PURE__ */ __name((convertedChunk, chunkSize) => convertedChunk.slice(0, chunkSize), "truncateArrayBufferChunk");
var addArrayBufferChunk = /* @__PURE__ */ __name((convertedChunk, { contents, length: previousLength }, length) => {
  const newContents = hasArrayBufferResize() ? resizeArrayBuffer(contents, length) : resizeArrayBufferSlow(contents, length);
  new Uint8Array(newContents).set(convertedChunk, previousLength);
  return newContents;
}, "addArrayBufferChunk");
var resizeArrayBufferSlow = /* @__PURE__ */ __name((contents, length) => {
  if (length <= contents.byteLength) {
    return contents;
  }
  const arrayBuffer = new ArrayBuffer(getNewContentsLength(length));
  new Uint8Array(arrayBuffer).set(new Uint8Array(contents), 0);
  return arrayBuffer;
}, "resizeArrayBufferSlow");
var resizeArrayBuffer = /* @__PURE__ */ __name((contents, length) => {
  if (length <= contents.maxByteLength) {
    contents.resize(length);
    return contents;
  }
  const arrayBuffer = new ArrayBuffer(length, { maxByteLength: getNewContentsLength(length) });
  new Uint8Array(arrayBuffer).set(new Uint8Array(contents), 0);
  return arrayBuffer;
}, "resizeArrayBuffer");
var getNewContentsLength = /* @__PURE__ */ __name((length) => SCALE_FACTOR ** Math.ceil(Math.log(length) / Math.log(SCALE_FACTOR)), "getNewContentsLength");
var SCALE_FACTOR = 2;
var finalizeArrayBuffer = /* @__PURE__ */ __name(({ contents, length }) => hasArrayBufferResize() ? contents : contents.slice(0, length), "finalizeArrayBuffer");
var hasArrayBufferResize = /* @__PURE__ */ __name(() => "resize" in ArrayBuffer.prototype, "hasArrayBufferResize");
var arrayBufferMethods = {
  init: initArrayBuffer,
  convertChunk: {
    string: useTextEncoder,
    buffer: useUint8Array,
    arrayBuffer: useUint8Array,
    dataView: useUint8ArrayWithOffset,
    typedArray: useUint8ArrayWithOffset,
    others: throwObjectStream
  },
  getSize: getLengthProperty,
  truncateChunk: truncateArrayBufferChunk,
  addChunk: addArrayBufferChunk,
  getFinalChunk: noop,
  finalize: finalizeArrayBuffer
};

// node_modules/get-stream/source/buffer.js
async function getStreamAsBuffer(stream2, options) {
  if (!("Buffer" in globalThis)) {
    throw new Error("getStreamAsBuffer() is only supported in Node.js");
  }
  try {
    return arrayBufferToNodeBuffer(await getStreamAsArrayBuffer(stream2, options));
  } catch (error) {
    if (error.bufferedData !== void 0) {
      error.bufferedData = arrayBufferToNodeBuffer(error.bufferedData);
    }
    throw error;
  }
}
__name(getStreamAsBuffer, "getStreamAsBuffer");
var arrayBufferToNodeBuffer = /* @__PURE__ */ __name((arrayBuffer) => globalThis.Buffer.from(arrayBuffer), "arrayBufferToNodeBuffer");

// node_modules/get-stream/source/index.js
Object.assign(nodeImports, { on: import_node_events.on, finished: import_promises.finished });

// node_modules/cacheable-request/dist/index.js
var import_http_cache_semantics = __toESM(require_http_cache_semantics(), 1);

// node_modules/@keyv/serialize/dist/index.js
var import_buffer2 = require("buffer");
var _serialize = /* @__PURE__ */ __name((data, escapeColonStrings = true) => {
  if (data === void 0 || data === null) {
    return "null";
  }
  if (typeof data === "string") {
    return JSON.stringify(
      escapeColonStrings && data.startsWith(":") ? `:${data}` : data
    );
  }
  if (import_buffer2.Buffer.isBuffer(data)) {
    return JSON.stringify(`:base64:${data.toString("base64")}`);
  }
  if (data?.toJSON) {
    data = data.toJSON();
  }
  if (typeof data === "object") {
    let s = "";
    const array = Array.isArray(data);
    s = array ? "[" : "{";
    let first = true;
    for (const k in data) {
      const ignore = typeof data[k] === "function" || !array && data[k] === void 0;
      if (!Object.hasOwn(data, k) || ignore) {
        continue;
      }
      if (!first) {
        s += ",";
      }
      first = false;
      if (array) {
        s += _serialize(data[k], escapeColonStrings);
      } else if (data[k] !== void 0) {
        s += `${_serialize(k, false)}:${_serialize(data[k], escapeColonStrings)}`;
      }
    }
    s += array ? "]" : "}";
    return s;
  }
  return JSON.stringify(data);
}, "_serialize");
var defaultSerialize = /* @__PURE__ */ __name((data) => {
  return _serialize(data, true);
}, "defaultSerialize");
var defaultDeserialize = /* @__PURE__ */ __name((data) => JSON.parse(data, (_, value) => {
  if (typeof value === "string") {
    if (value.startsWith(":base64:")) {
      return import_buffer2.Buffer.from(value.slice(8), "base64");
    }
    return value.startsWith(":") ? value.slice(1) : value;
  }
  return value;
}), "defaultDeserialize");

// node_modules/keyv/dist/index.js
var EventManager = class {
  static {
    __name(this, "EventManager");
  }
  _eventListeners;
  _maxListeners;
  constructor() {
    this._eventListeners = /* @__PURE__ */ new Map();
    this._maxListeners = 100;
  }
  maxListeners() {
    return this._maxListeners;
  }
  // Add an event listener
  addListener(event, listener) {
    this.on(event, listener);
  }
  on(event, listener) {
    if (!this._eventListeners.has(event)) {
      this._eventListeners.set(event, []);
    }
    const listeners = this._eventListeners.get(event);
    if (listeners) {
      if (listeners.length >= this._maxListeners) {
        console.warn(
          `MaxListenersExceededWarning: Possible event memory leak detected. ${listeners.length + 1} ${event} listeners added. Use setMaxListeners() to increase limit.`
        );
      }
      listeners.push(listener);
    }
    return this;
  }
  // Remove an event listener
  removeListener(event, listener) {
    this.off(event, listener);
  }
  off(event, listener) {
    const listeners = this._eventListeners.get(event) ?? [];
    const index = listeners.indexOf(listener);
    if (index !== -1) {
      listeners.splice(index, 1);
    }
    if (listeners.length === 0) {
      this._eventListeners.delete(event);
    }
  }
  once(event, listener) {
    const onceListener = /* @__PURE__ */ __name((...arguments_) => {
      listener(...arguments_);
      this.off(event, onceListener);
    }, "onceListener");
    this.on(event, onceListener);
  }
  // Emit an event
  // biome-ignore lint/suspicious/noExplicitAny: type format
  emit(event, ...arguments_) {
    const listeners = this._eventListeners.get(event);
    if (listeners && listeners.length > 0) {
      for (const listener of listeners) {
        listener(...arguments_);
      }
    }
  }
  // Get all listeners for a specific event
  listeners(event) {
    return this._eventListeners.get(event) ?? [];
  }
  // Remove all listeners for a specific event
  removeAllListeners(event) {
    if (event) {
      this._eventListeners.delete(event);
    } else {
      this._eventListeners.clear();
    }
  }
  // Set the maximum number of listeners for a single event
  setMaxListeners(n2) {
    this._maxListeners = n2;
  }
};
var event_manager_default = EventManager;
var HooksManager = class extends event_manager_default {
  static {
    __name(this, "HooksManager");
  }
  _hookHandlers;
  constructor() {
    super();
    this._hookHandlers = /* @__PURE__ */ new Map();
  }
  // Adds a handler function for a specific event
  addHandler(event, handler) {
    const eventHandlers = this._hookHandlers.get(event);
    if (eventHandlers) {
      eventHandlers.push(handler);
    } else {
      this._hookHandlers.set(event, [handler]);
    }
  }
  // Removes a specific handler function for a specific event
  removeHandler(event, handler) {
    const eventHandlers = this._hookHandlers.get(event);
    if (eventHandlers) {
      const index = eventHandlers.indexOf(handler);
      if (index !== -1) {
        eventHandlers.splice(index, 1);
      }
    }
  }
  // Triggers all handlers for a specific event with provided data
  // biome-ignore lint/suspicious/noExplicitAny: type format
  trigger(event, data) {
    const eventHandlers = this._hookHandlers.get(event);
    if (eventHandlers) {
      for (const handler of eventHandlers) {
        try {
          handler(data);
        } catch (error) {
          this.emit(
            "error",
            new Error(
              `Error in hook handler for event "${event}": ${error.message}`
            )
          );
        }
      }
    }
  }
  // Provides read-only access to the current handlers
  get handlers() {
    return new Map(this._hookHandlers);
  }
};
var hooks_manager_default = HooksManager;
var StatsManager = class extends event_manager_default {
  static {
    __name(this, "StatsManager");
  }
  enabled = true;
  hits = 0;
  misses = 0;
  sets = 0;
  deletes = 0;
  errors = 0;
  constructor(enabled) {
    super();
    if (enabled !== void 0) {
      this.enabled = enabled;
    }
    this.reset();
  }
  hit() {
    if (this.enabled) {
      this.hits++;
    }
  }
  miss() {
    if (this.enabled) {
      this.misses++;
    }
  }
  set() {
    if (this.enabled) {
      this.sets++;
    }
  }
  delete() {
    if (this.enabled) {
      this.deletes++;
    }
  }
  hitsOrMisses(array) {
    for (const item of array) {
      if (item === void 0) {
        this.miss();
      } else {
        this.hit();
      }
    }
  }
  reset() {
    this.hits = 0;
    this.misses = 0;
    this.sets = 0;
    this.deletes = 0;
    this.errors = 0;
  }
};
var stats_manager_default = StatsManager;
var iterableAdapters = [
  "sqlite",
  "postgres",
  "mysql",
  "mongo",
  "redis",
  "valkey",
  "etcd"
];
var Keyv = class extends event_manager_default {
  static {
    __name(this, "Keyv");
  }
  opts;
  iterator;
  hooks = new hooks_manager_default();
  stats = new stats_manager_default(false);
  /**
   * Time to live in milliseconds
   */
  _ttl;
  /**
   * Namespace
   */
  _namespace;
  /**
   * Store
   */
  // biome-ignore lint/suspicious/noExplicitAny: type format
  _store = /* @__PURE__ */ new Map();
  _serialize = defaultSerialize;
  _deserialize = defaultDeserialize;
  _compression;
  _useKeyPrefix = true;
  _throwOnErrors = false;
  /**
   * Keyv Constructor
   * @param {KeyvStoreAdapter | KeyvOptions} store
   * @param {Omit<KeyvOptions, 'store'>} [options] if you provide the store you can then provide the Keyv Options
   */
  constructor(store, options) {
    super();
    options ??= {};
    store ??= {};
    this.opts = {
      namespace: "keyv",
      serialize: defaultSerialize,
      deserialize: defaultDeserialize,
      emitErrors: true,
      // @ts-expect-error - Map is not a KeyvStoreAdapter
      store: /* @__PURE__ */ new Map(),
      ...options
    };
    if (store && store.get) {
      this.opts.store = store;
    } else {
      this.opts = {
        ...this.opts,
        ...store
      };
    }
    this._store = this.opts.store ?? /* @__PURE__ */ new Map();
    this._compression = this.opts.compression;
    this._serialize = this.opts.serialize;
    this._deserialize = this.opts.deserialize;
    if (this.opts.namespace) {
      this._namespace = this.opts.namespace;
    }
    if (this._store) {
      if (!this._isValidStorageAdapter(this._store)) {
        throw new Error("Invalid storage adapter");
      }
      if (typeof this._store.on === "function") {
        this._store.on("error", (error) => this.emit("error", error));
      }
      this._store.namespace = this._namespace;
      if (typeof this._store[Symbol.iterator] === "function" && this._store instanceof Map) {
        this.iterator = this.generateIterator(
          this._store
        );
      } else if ("iterator" in this._store && this._store.opts && this._checkIterableAdapter()) {
        this.iterator = this.generateIterator(
          // biome-ignore lint/style/noNonNullAssertion: need to fix
          this._store.iterator.bind(this._store)
        );
      }
    }
    if (this.opts.stats) {
      this.stats.enabled = this.opts.stats;
    }
    if (this.opts.ttl) {
      this._ttl = this.opts.ttl;
    }
    if (this.opts.useKeyPrefix !== void 0) {
      this._useKeyPrefix = this.opts.useKeyPrefix;
    }
    if (this.opts.throwOnErrors !== void 0) {
      this._throwOnErrors = this.opts.throwOnErrors;
    }
  }
  /**
   * Get the current store
   */
  // biome-ignore lint/suspicious/noExplicitAny: type format
  get store() {
    return this._store;
  }
  /**
   * Set the current store. This will also set the namespace, event error handler, and generate the iterator. If the store is not valid it will throw an error.
   * @param {KeyvStoreAdapter | Map<any, any> | any} store the store to set
   */
  // biome-ignore lint/suspicious/noExplicitAny: type format
  set store(store) {
    if (this._isValidStorageAdapter(store)) {
      this._store = store;
      this.opts.store = store;
      if (typeof store.on === "function") {
        store.on("error", (error) => this.emit("error", error));
      }
      if (this._namespace) {
        this._store.namespace = this._namespace;
      }
      if (typeof store[Symbol.iterator] === "function" && store instanceof Map) {
        this.iterator = this.generateIterator(
          store
        );
      } else if ("iterator" in store && store.opts && this._checkIterableAdapter()) {
        this.iterator = this.generateIterator(store.iterator?.bind(store));
      }
    } else {
      throw new Error("Invalid storage adapter");
    }
  }
  /**
   * Get the current compression function
   * @returns {CompressionAdapter} The current compression function
   */
  get compression() {
    return this._compression;
  }
  /**
   * Set the current compression function
   * @param {CompressionAdapter} compress The compression function to set
   */
  set compression(compress) {
    this._compression = compress;
  }
  /**
   * Get the current namespace.
   * @returns {string | undefined} The current namespace.
   */
  get namespace() {
    return this._namespace;
  }
  /**
   * Set the current namespace.
   * @param {string | undefined} namespace The namespace to set.
   */
  set namespace(namespace) {
    this._namespace = namespace;
    this.opts.namespace = namespace;
    this._store.namespace = namespace;
    if (this.opts.store) {
      this.opts.store.namespace = namespace;
    }
  }
  /**
   * Get the current TTL.
   * @returns {number} The current TTL in milliseconds.
   */
  get ttl() {
    return this._ttl;
  }
  /**
   * Set the current TTL.
   * @param {number} ttl The TTL to set in milliseconds.
   */
  set ttl(ttl2) {
    this.opts.ttl = ttl2;
    this._ttl = ttl2;
  }
  /**
   * Get the current serialize function.
   * @returns {Serialize} The current serialize function.
   */
  get serialize() {
    return this._serialize;
  }
  /**
   * Set the current serialize function.
   * @param {Serialize} serialize The serialize function to set.
   */
  set serialize(serialize) {
    this.opts.serialize = serialize;
    this._serialize = serialize;
  }
  /**
   * Get the current deserialize function.
   * @returns {Deserialize} The current deserialize function.
   */
  get deserialize() {
    return this._deserialize;
  }
  /**
   * Set the current deserialize function.
   * @param {Deserialize} deserialize The deserialize function to set.
   */
  set deserialize(deserialize) {
    this.opts.deserialize = deserialize;
    this._deserialize = deserialize;
  }
  /**
   * Get the current useKeyPrefix value. This will enable or disable key prefixing.
   * @returns {boolean} The current useKeyPrefix value.
   * @default true
   */
  get useKeyPrefix() {
    return this._useKeyPrefix;
  }
  /**
   * Set the current useKeyPrefix value. This will enable or disable key prefixing.
   * @param {boolean} value The useKeyPrefix value to set.
   */
  set useKeyPrefix(value) {
    this._useKeyPrefix = value;
    this.opts.useKeyPrefix = value;
  }
  /**
   * Get the current throwErrors value. This will enable or disable throwing errors on methods in addition to emitting them.
   * @return {boolean} The current throwOnErrors value.
   */
  get throwOnErrors() {
    return this._throwOnErrors;
  }
  /**
   * Set the current throwOnErrors value. This will enable or disable throwing errors on methods in addition to emitting them.
   * @param {boolean} value The throwOnErrors value to set.
   */
  set throwOnErrors(value) {
    this._throwOnErrors = value;
    this.opts.throwOnErrors = value;
  }
  generateIterator(iterator) {
    const function_ = /* @__PURE__ */ __name(async function* () {
      for await (const [key, raw] of typeof iterator === "function" ? iterator(this._store.namespace) : iterator) {
        const data = await this.deserializeData(raw);
        if (this._useKeyPrefix && this._store.namespace && !key.includes(this._store.namespace)) {
          continue;
        }
        if (typeof data.expires === "number" && Date.now() > data.expires) {
          await this.delete(key);
          continue;
        }
        yield [this._getKeyUnprefix(key), data.value];
      }
    }, "function_");
    return function_.bind(this);
  }
  _checkIterableAdapter() {
    return iterableAdapters.includes(this._store.opts.dialect) || iterableAdapters.some(
      (element) => this._store.opts.url.includes(element)
    );
  }
  _getKeyPrefix(key) {
    if (!this._useKeyPrefix) {
      return key;
    }
    if (!this._namespace) {
      return key;
    }
    if (key.startsWith(`${this._namespace}:`)) {
      return key;
    }
    return `${this._namespace}:${key}`;
  }
  _getKeyPrefixArray(keys2) {
    if (!this._useKeyPrefix) {
      return keys2;
    }
    if (!this._namespace) {
      return keys2;
    }
    return keys2.map((key) => `${this._namespace}:${key}`);
  }
  _getKeyUnprefix(key) {
    if (!this._useKeyPrefix) {
      return key;
    }
    return key.split(":").splice(1).join(":");
  }
  // biome-ignore lint/suspicious/noExplicitAny: type format
  _isValidStorageAdapter(store) {
    return store instanceof Map || typeof store.get === "function" && typeof store.set === "function" && typeof store.delete === "function" && typeof store.clear === "function";
  }
  // eslint-disable-next-line @stylistic/max-len
  async get(key, options) {
    const { store } = this.opts;
    const isArray2 = Array.isArray(key);
    const keyPrefixed = isArray2 ? this._getKeyPrefixArray(key) : this._getKeyPrefix(key);
    const isDataExpired = /* @__PURE__ */ __name((data) => typeof data.expires === "number" && Date.now() > data.expires, "isDataExpired");
    if (isArray2) {
      if (options?.raw === true) {
        return this.getMany(key, { raw: true });
      }
      return this.getMany(key, { raw: false });
    }
    this.hooks.trigger("preGet", { key: keyPrefixed });
    let rawData;
    try {
      rawData = await store.get(keyPrefixed);
    } catch (error) {
      if (this.throwOnErrors) {
        throw error;
      }
    }
    const deserializedData = typeof rawData === "string" || this.opts.compression ? await this.deserializeData(rawData) : rawData;
    if (deserializedData === void 0 || deserializedData === null) {
      this.hooks.trigger("postGet", {
        key: keyPrefixed,
        value: void 0
      });
      this.stats.miss();
      return void 0;
    }
    if (isDataExpired(deserializedData)) {
      await this.delete(key);
      this.hooks.trigger("postGet", {
        key: keyPrefixed,
        value: void 0
      });
      this.stats.miss();
      return void 0;
    }
    this.hooks.trigger("postGet", {
      key: keyPrefixed,
      value: deserializedData
    });
    this.stats.hit();
    return options?.raw ? deserializedData : deserializedData.value;
  }
  async getMany(keys2, options) {
    const { store } = this.opts;
    const keyPrefixed = this._getKeyPrefixArray(keys2);
    const isDataExpired = /* @__PURE__ */ __name((data) => typeof data.expires === "number" && Date.now() > data.expires, "isDataExpired");
    this.hooks.trigger("preGetMany", { keys: keyPrefixed });
    if (store.getMany === void 0) {
      const promises = keyPrefixed.map(async (key) => {
        const rawData2 = await store.get(key);
        const deserializedRow = typeof rawData2 === "string" || this.opts.compression ? await this.deserializeData(rawData2) : rawData2;
        if (deserializedRow === void 0 || deserializedRow === null) {
          return void 0;
        }
        if (isDataExpired(deserializedRow)) {
          await this.delete(key);
          return void 0;
        }
        return options?.raw ? deserializedRow : deserializedRow.value;
      });
      const deserializedRows = await Promise.allSettled(promises);
      const result2 = deserializedRows.map(
        // biome-ignore lint/suspicious/noExplicitAny: type format
        (row) => row.value
      );
      this.hooks.trigger("postGetMany", result2);
      if (result2.length > 0) {
        this.stats.hit();
      }
      return result2;
    }
    const rawData = await store.getMany(keyPrefixed);
    const result = [];
    const expiredKeys = [];
    for (const index in rawData) {
      let row = rawData[index];
      if (typeof row === "string") {
        row = await this.deserializeData(row);
      }
      if (row === void 0 || row === null) {
        result.push(void 0);
        continue;
      }
      if (isDataExpired(row)) {
        expiredKeys.push(keys2[index]);
        result.push(void 0);
        continue;
      }
      const value = options?.raw ? row : row.value;
      result.push(value);
    }
    if (expiredKeys.length > 0) {
      await this.deleteMany(expiredKeys);
    }
    this.hooks.trigger("postGetMany", result);
    if (result.length > 0) {
      this.stats.hit();
    }
    return result;
  }
  /**
   * Get the raw value of a key. This is the replacement for setting raw to true in the get() method.
   * @param {string} key the key to get
   * @returns {Promise<StoredDataRaw<Value> | undefined>} will return a StoredDataRaw<Value> or undefined if the key does not exist or is expired.
   */
  async getRaw(key) {
    const { store } = this.opts;
    const keyPrefixed = this._getKeyPrefix(key);
    this.hooks.trigger("preGetRaw", { key: keyPrefixed });
    const rawData = await store.get(keyPrefixed);
    if (rawData === void 0 || rawData === null) {
      this.hooks.trigger("postGetRaw", {
        key: keyPrefixed,
        value: void 0
      });
      this.stats.miss();
      return void 0;
    }
    const deserializedData = typeof rawData === "string" || this.opts.compression ? await this.deserializeData(rawData) : rawData;
    if (deserializedData !== void 0 && deserializedData.expires !== void 0 && deserializedData.expires !== null && // biome-ignore lint/style/noNonNullAssertion: need to fix
    deserializedData.expires < Date.now()) {
      this.hooks.trigger("postGetRaw", {
        key: keyPrefixed,
        value: void 0
      });
      this.stats.miss();
      await this.delete(key);
      return void 0;
    }
    this.stats.hit();
    this.hooks.trigger("postGetRaw", {
      key: keyPrefixed,
      value: deserializedData
    });
    return deserializedData;
  }
  /**
   * Get the raw values of many keys. This is the replacement for setting raw to true in the getMany() method.
   * @param {string[]} keys the keys to get
   * @returns {Promise<Array<StoredDataRaw<Value>>>} will return an array of StoredDataRaw<Value> or undefined if the key does not exist or is expired.
   */
  async getManyRaw(keys2) {
    const { store } = this.opts;
    const keyPrefixed = this._getKeyPrefixArray(keys2);
    if (keys2.length === 0) {
      const result2 = Array.from({ length: keys2.length }).fill(
        void 0
      );
      this.stats.misses += keys2.length;
      this.hooks.trigger("postGetManyRaw", {
        keys: keyPrefixed,
        values: result2
      });
      return result2;
    }
    let result = [];
    if (store.getMany === void 0) {
      const promises = keyPrefixed.map(async (key) => {
        const rawData = await store.get(key);
        if (rawData !== void 0 && rawData !== null) {
          return this.deserializeData(rawData);
        }
        return void 0;
      });
      const deserializedRows = await Promise.allSettled(promises);
      result = deserializedRows.map(
        // biome-ignore lint/suspicious/noExplicitAny: type format
        (row) => row.value
      );
    } else {
      const rawData = await store.getMany(keyPrefixed);
      for (const row of rawData) {
        if (row !== void 0 && row !== null) {
          result.push(await this.deserializeData(row));
        } else {
          result.push(void 0);
        }
      }
    }
    const expiredKeys = [];
    const isDataExpired = /* @__PURE__ */ __name((data) => typeof data.expires === "number" && Date.now() > data.expires, "isDataExpired");
    for (const [index, row] of result.entries()) {
      if (row !== void 0 && isDataExpired(row)) {
        expiredKeys.push(keyPrefixed[index]);
        result[index] = void 0;
      }
    }
    if (expiredKeys.length > 0) {
      await this.deleteMany(expiredKeys);
    }
    this.stats.hitsOrMisses(result);
    this.hooks.trigger("postGetManyRaw", {
      keys: keyPrefixed,
      values: result
    });
    return result;
  }
  /**
   * Set an item to the store
   * @param {string | Array<KeyvEntry>} key the key to use. If you pass in an array of KeyvEntry it will set many items
   * @param {Value} value the value of the key
   * @param {number} [ttl] time to live in milliseconds
   * @returns {boolean} if it sets then it will return a true. On failure will return false.
   */
  async set(key, value, ttl2) {
    const data = { key, value, ttl: ttl2 };
    this.hooks.trigger("preSet", data);
    const keyPrefixed = this._getKeyPrefix(data.key);
    data.ttl ??= this._ttl;
    if (data.ttl === 0) {
      data.ttl = void 0;
    }
    const { store } = this.opts;
    const expires = typeof data.ttl === "number" ? Date.now() + data.ttl : void 0;
    if (typeof data.value === "symbol") {
      this.emit("error", "symbol cannot be serialized");
      throw new Error("symbol cannot be serialized");
    }
    const formattedValue = { value: data.value, expires };
    const serializedValue = await this.serializeData(formattedValue);
    let result = true;
    try {
      const value2 = await store.set(keyPrefixed, serializedValue, data.ttl);
      if (typeof value2 === "boolean") {
        result = value2;
      }
    } catch (error) {
      result = false;
      this.emit("error", error);
      if (this._throwOnErrors) {
        throw error;
      }
    }
    this.hooks.trigger("postSet", {
      key: keyPrefixed,
      value: serializedValue,
      ttl: ttl2
    });
    this.stats.set();
    return result;
  }
  /**
   * Set many items to the store
   * @param {Array<KeyvEntry>} entries the entries to set
   * @returns {boolean[]} will return an array of booleans if it sets then it will return a true. On failure will return false.
   */
  // biome-ignore lint/correctness/noUnusedVariables: type format
  async setMany(entries2) {
    let results = [];
    try {
      if (this._store.setMany === void 0) {
        const promises = [];
        for (const entry of entries2) {
          promises.push(this.set(entry.key, entry.value, entry.ttl));
        }
        const promiseResults = await Promise.all(promises);
        results = promiseResults;
      } else {
        const serializedEntries = await Promise.all(
          entries2.map(async ({ key, value, ttl: ttl2 }) => {
            ttl2 ??= this._ttl;
            if (ttl2 === 0) {
              ttl2 = void 0;
            }
            const expires = typeof ttl2 === "number" ? Date.now() + ttl2 : void 0;
            if (typeof value === "symbol") {
              this.emit("error", "symbol cannot be serialized");
              throw new Error("symbol cannot be serialized");
            }
            const formattedValue = { value, expires };
            const serializedValue = await this.serializeData(formattedValue);
            const keyPrefixed = this._getKeyPrefix(key);
            return { key: keyPrefixed, value: serializedValue, ttl: ttl2 };
          })
        );
        results = await this._store.setMany(serializedEntries);
      }
    } catch (error) {
      this.emit("error", error);
      if (this._throwOnErrors) {
        throw error;
      }
      results = entries2.map(() => false);
    }
    return results;
  }
  /**
   * Delete an Entry
   * @param {string | string[]} key the key to be deleted. if an array it will delete many items
   * @returns {boolean} will return true if item or items are deleted. false if there is an error
   */
  async delete(key) {
    const { store } = this.opts;
    if (Array.isArray(key)) {
      return this.deleteMany(key);
    }
    const keyPrefixed = this._getKeyPrefix(key);
    this.hooks.trigger("preDelete", { key: keyPrefixed });
    let result = true;
    try {
      const value = await store.delete(keyPrefixed);
      if (typeof value === "boolean") {
        result = value;
      }
    } catch (error) {
      result = false;
      this.emit("error", error);
      if (this._throwOnErrors) {
        throw error;
      }
    }
    this.hooks.trigger("postDelete", {
      key: keyPrefixed,
      value: result
    });
    this.stats.delete();
    return result;
  }
  /**
   * Delete many items from the store
   * @param {string[]} keys the keys to be deleted
   * @returns {boolean} will return true if item or items are deleted. false if there is an error
   */
  async deleteMany(keys2) {
    try {
      const { store } = this.opts;
      const keyPrefixed = this._getKeyPrefixArray(keys2);
      this.hooks.trigger("preDelete", { key: keyPrefixed });
      if (store.deleteMany !== void 0) {
        return await store.deleteMany(keyPrefixed);
      }
      const promises = keyPrefixed.map(async (key) => store.delete(key));
      const results = await Promise.all(promises);
      const returnResult = results.every(Boolean);
      this.hooks.trigger("postDelete", {
        key: keyPrefixed,
        value: returnResult
      });
      return returnResult;
    } catch (error) {
      this.emit("error", error);
      if (this._throwOnErrors) {
        throw error;
      }
      return false;
    }
  }
  /**
   * Clear the store
   * @returns {void}
   */
  async clear() {
    this.emit("clear");
    const { store } = this.opts;
    try {
      await store.clear();
    } catch (error) {
      this.emit("error", error);
      if (this._throwOnErrors) {
        throw error;
      }
    }
  }
  async has(key) {
    if (Array.isArray(key)) {
      return this.hasMany(key);
    }
    const keyPrefixed = this._getKeyPrefix(key);
    const { store } = this.opts;
    if (store.has !== void 0 && !(store instanceof Map)) {
      return store.has(keyPrefixed);
    }
    let rawData;
    try {
      rawData = await store.get(keyPrefixed);
    } catch (error) {
      this.emit("error", error);
      if (this._throwOnErrors) {
        throw error;
      }
      return false;
    }
    if (rawData) {
      const data = await this.deserializeData(rawData);
      if (data) {
        if (data.expires === void 0 || data.expires === null) {
          return true;
        }
        return data.expires > Date.now();
      }
    }
    return false;
  }
  /**
   * Check if many keys exist
   * @param {string[]} keys the keys to check
   * @returns {boolean[]} will return an array of booleans if the keys exist
   */
  async hasMany(keys2) {
    const keyPrefixed = this._getKeyPrefixArray(keys2);
    const { store } = this.opts;
    if (store.hasMany !== void 0) {
      return store.hasMany(keyPrefixed);
    }
    const results = [];
    for (const key of keys2) {
      results.push(await this.has(key));
    }
    return results;
  }
  /**
   * Will disconnect the store. This is only available if the store has a disconnect method
   * @returns {Promise<void>}
   */
  async disconnect() {
    const { store } = this.opts;
    this.emit("disconnect");
    if (typeof store.disconnect === "function") {
      return store.disconnect();
    }
  }
  // biome-ignore lint/suspicious/noExplicitAny: type format
  emit(event, ...arguments_) {
    if (event === "error" && !this.opts.emitErrors) {
      return;
    }
    super.emit(event, ...arguments_);
  }
  async serializeData(data) {
    if (!this._serialize) {
      return data;
    }
    if (this._compression?.compress) {
      return this._serialize({
        value: await this._compression.compress(data.value),
        expires: data.expires
      });
    }
    return this._serialize(data);
  }
  async deserializeData(data) {
    if (!this._deserialize) {
      return data;
    }
    if (this._compression?.decompress && typeof data === "string") {
      const result = await this._deserialize(data);
      return {
        value: await this._compression.decompress(result?.value),
        expires: result?.expires
      };
    }
    if (typeof data === "string") {
      return this._deserialize(data);
    }
    return void 0;
  }
};

// node_modules/mimic-response/index.js
var knownProperties = [
  "aborted",
  "complete",
  "headers",
  "httpVersion",
  "httpVersionMinor",
  "httpVersionMajor",
  "method",
  "rawHeaders",
  "rawTrailers",
  "setTimeout",
  "socket",
  "statusCode",
  "statusMessage",
  "trailers",
  "url"
];
function mimicResponse(fromStream, toStream) {
  if (toStream._readableState.autoDestroy) {
    throw new Error("The second stream must have the `autoDestroy` option set to `false`");
  }
  const fromProperties = /* @__PURE__ */ new Set([...Object.keys(fromStream), ...knownProperties]);
  const properties = {};
  for (const property of fromProperties) {
    if (property in toStream) {
      continue;
    }
    properties[property] = {
      get() {
        const value = fromStream[property];
        const isFunction3 = typeof value === "function";
        return isFunction3 ? value.bind(fromStream) : value;
      },
      set(value) {
        fromStream[property] = value;
      },
      enumerable: true,
      configurable: false
    };
  }
  Object.defineProperties(toStream, properties);
  fromStream.once("aborted", () => {
    toStream.destroy();
    toStream.emit("aborted");
  });
  fromStream.once("close", () => {
    if (fromStream.complete) {
      if (toStream.readable) {
        toStream.once("end", () => {
          toStream.emit("close");
        });
      } else {
        toStream.emit("close");
      }
    } else {
      toStream.emit("close");
    }
  });
  return toStream;
}
__name(mimicResponse, "mimicResponse");

// node_modules/normalize-url/index.js
var DATA_URL_DEFAULT_MIME_TYPE = "text/plain";
var DATA_URL_DEFAULT_CHARSET = "us-ascii";
var testParameter = /* @__PURE__ */ __name((name, filters) => filters.some((filter) => filter instanceof RegExp ? filter.test(name) : filter === name), "testParameter");
var supportedProtocols = /* @__PURE__ */ new Set([
  "https:",
  "http:",
  "file:"
]);
var hasCustomProtocol = /* @__PURE__ */ __name((urlString) => {
  try {
    const { protocol } = new URL(urlString);
    return protocol.endsWith(":") && !protocol.includes(".") && !supportedProtocols.has(protocol);
  } catch {
    return false;
  }
}, "hasCustomProtocol");
var normalizeDataURL = /* @__PURE__ */ __name((urlString, { stripHash }) => {
  const match = /^data:(?<type>[^,]*?),(?<data>[^#]*?)(?:#(?<hash>.*))?$/.exec(urlString);
  if (!match) {
    throw new Error(`Invalid URL: ${urlString}`);
  }
  const { type, data, hash } = match.groups;
  const mediaType = type.split(";");
  const isBase64 = mediaType.at(-1) === "base64";
  if (isBase64) {
    mediaType.pop();
  }
  const mimeType = mediaType.shift()?.toLowerCase() ?? "";
  const attributes = mediaType.map((attribute) => {
    let [key, value = ""] = attribute.split("=").map((string) => string.trim());
    if (key === "charset") {
      value = value.toLowerCase();
      if (value === DATA_URL_DEFAULT_CHARSET) {
        return "";
      }
    }
    return `${key}${value ? `=${value}` : ""}`;
  }).filter(Boolean);
  const normalizedMediaType = [...attributes];
  if (isBase64) {
    normalizedMediaType.push("base64");
  }
  if (normalizedMediaType.length > 0 || mimeType && mimeType !== DATA_URL_DEFAULT_MIME_TYPE) {
    normalizedMediaType.unshift(mimeType);
  }
  const hashPart = stripHash || !hash ? "" : `#${hash}`;
  return `data:${normalizedMediaType.join(";")},${isBase64 ? data.trim() : data}${hashPart}`;
}, "normalizeDataURL");
function normalizeUrl(urlString, options) {
  options = {
    defaultProtocol: "http",
    normalizeProtocol: true,
    forceHttp: false,
    forceHttps: false,
    stripAuthentication: true,
    stripHash: false,
    stripTextFragment: true,
    stripWWW: true,
    removeQueryParameters: [/^utm_\w+/i],
    removeTrailingSlash: true,
    removeSingleSlash: true,
    removeDirectoryIndex: false,
    removeExplicitPort: false,
    sortQueryParameters: true,
    removePath: false,
    transformPath: false,
    ...options
  };
  if (typeof options.defaultProtocol === "string" && !options.defaultProtocol.endsWith(":")) {
    options.defaultProtocol = `${options.defaultProtocol}:`;
  }
  urlString = urlString.trim();
  if (/^data:/i.test(urlString)) {
    return normalizeDataURL(urlString, options);
  }
  if (hasCustomProtocol(urlString)) {
    return urlString;
  }
  const hasRelativeProtocol = urlString.startsWith("//");
  const isRelativeUrl = !hasRelativeProtocol && /^\.*\//.test(urlString);
  if (!isRelativeUrl) {
    urlString = urlString.replace(/^(?!(?:\w+:)?\/\/)|^\/\//, options.defaultProtocol);
  }
  const urlObject = new URL(urlString);
  if (options.forceHttp && options.forceHttps) {
    throw new Error("The `forceHttp` and `forceHttps` options cannot be used together");
  }
  if (options.forceHttp && urlObject.protocol === "https:") {
    urlObject.protocol = "http:";
  }
  if (options.forceHttps && urlObject.protocol === "http:") {
    urlObject.protocol = "https:";
  }
  if (options.stripAuthentication) {
    urlObject.username = "";
    urlObject.password = "";
  }
  if (options.stripHash) {
    urlObject.hash = "";
  } else if (options.stripTextFragment) {
    urlObject.hash = urlObject.hash.replace(/#?:~:text.*?$/i, "");
  }
  if (urlObject.pathname) {
    const protocolRegex = /\b[a-z][a-z\d+\-.]{1,50}:\/\//g;
    let lastIndex = 0;
    let result = "";
    for (; ; ) {
      const match = protocolRegex.exec(urlObject.pathname);
      if (!match) {
        break;
      }
      const protocol = match[0];
      const protocolAtIndex = match.index;
      const intermediate = urlObject.pathname.slice(lastIndex, protocolAtIndex);
      result += intermediate.replace(/\/{2,}/g, "/");
      result += protocol;
      lastIndex = protocolAtIndex + protocol.length;
    }
    const remnant = urlObject.pathname.slice(lastIndex, urlObject.pathname.length);
    result += remnant.replace(/\/{2,}/g, "/");
    urlObject.pathname = result;
  }
  if (urlObject.pathname) {
    try {
      urlObject.pathname = decodeURI(urlObject.pathname).replace(/\\/g, "%5C");
    } catch {
    }
  }
  if (options.removeDirectoryIndex === true) {
    options.removeDirectoryIndex = [/^index\.[a-z]+$/];
  }
  if (Array.isArray(options.removeDirectoryIndex) && options.removeDirectoryIndex.length > 0) {
    const pathComponents = urlObject.pathname.split("/").filter(Boolean);
    const lastComponent = pathComponents.at(-1);
    if (lastComponent && testParameter(lastComponent, options.removeDirectoryIndex)) {
      pathComponents.pop();
      urlObject.pathname = pathComponents.length > 0 ? `/${pathComponents.join("/")}/` : "/";
    }
  }
  if (options.removePath) {
    urlObject.pathname = "/";
  }
  if (options.transformPath && typeof options.transformPath === "function") {
    const pathComponents = urlObject.pathname.split("/").filter(Boolean);
    const newComponents = options.transformPath(pathComponents);
    urlObject.pathname = newComponents?.length > 0 ? `/${newComponents.join("/")}` : "/";
  }
  if (urlObject.hostname) {
    urlObject.hostname = urlObject.hostname.replace(/\.$/, "");
    if (options.stripWWW && /^www\.(?!www\.)[a-z\-\d]{1,63}\.[a-z.\-\d]{2,63}$/.test(urlObject.hostname)) {
      urlObject.hostname = urlObject.hostname.replace(/^www\./, "");
    }
  }
  if (Array.isArray(options.removeQueryParameters)) {
    for (const key of [...urlObject.searchParams.keys()]) {
      if (testParameter(key, options.removeQueryParameters)) {
        urlObject.searchParams.delete(key);
      }
    }
  }
  if (!Array.isArray(options.keepQueryParameters) && options.removeQueryParameters === true) {
    urlObject.search = "";
  }
  if (Array.isArray(options.keepQueryParameters) && options.keepQueryParameters.length > 0) {
    for (const key of [...urlObject.searchParams.keys()]) {
      if (!testParameter(key, options.keepQueryParameters)) {
        urlObject.searchParams.delete(key);
      }
    }
  }
  if (options.sortQueryParameters) {
    const originalSearch = urlObject.search;
    urlObject.searchParams.sort();
    try {
      urlObject.search = decodeURIComponent(urlObject.search);
    } catch {
    }
    const partsWithoutEquals = originalSearch.slice(1).split("&").filter((p) => p && !p.includes("="));
    for (const part of partsWithoutEquals) {
      const decoded = decodeURIComponent(part);
      urlObject.search = urlObject.search.replace(`?${decoded}=`, `?${decoded}`).replace(`&${decoded}=`, `&${decoded}`);
    }
  }
  if (options.removeTrailingSlash) {
    urlObject.pathname = urlObject.pathname.replace(/\/$/, "");
  }
  if (options.removeExplicitPort && urlObject.port) {
    urlObject.port = "";
  }
  const oldUrlString = urlString;
  urlString = urlObject.toString();
  if (!options.removeSingleSlash && urlObject.pathname === "/" && !oldUrlString.endsWith("/") && urlObject.hash === "") {
    urlString = urlString.replace(/\/$/, "");
  }
  if ((options.removeTrailingSlash || urlObject.pathname === "/") && urlObject.hash === "" && options.removeSingleSlash) {
    urlString = urlString.replace(/\/$/, "");
  }
  if (hasRelativeProtocol && !options.normalizeProtocol) {
    urlString = urlString.replace(/^http:\/\//, "//");
  }
  if (options.stripProtocol) {
    urlString = urlString.replace(/^(?:https?:)?\/\//, "");
  }
  return urlString;
}
__name(normalizeUrl, "normalizeUrl");

// node_modules/responselike/index.js
var import_node_stream = require("node:stream");

// node_modules/lowercase-keys/index.js
function lowercaseKeys(object) {
  return Object.fromEntries(Object.entries(object).map(([key, value]) => [key.toLowerCase(), value]));
}
__name(lowercaseKeys, "lowercaseKeys");

// node_modules/responselike/index.js
var Response = class extends import_node_stream.Readable {
  static {
    __name(this, "Response");
  }
  statusCode;
  headers;
  body;
  url;
  complete;
  constructor({ statusCode, headers, body, url }) {
    if (typeof statusCode !== "number") {
      throw new TypeError("Argument `statusCode` should be a number");
    }
    if (typeof headers !== "object") {
      throw new TypeError("Argument `headers` should be an object");
    }
    if (!(body instanceof Uint8Array)) {
      throw new TypeError("Argument `body` should be a buffer");
    }
    if (typeof url !== "string") {
      throw new TypeError("Argument `url` should be a string");
    }
    let bodyPushed = false;
    super({
      read() {
        if (!bodyPushed) {
          bodyPushed = true;
          this.push(body);
          return;
        }
        this.push(null);
      }
    });
    this.statusCode = statusCode;
    this.headers = lowercaseKeys(headers);
    this.body = body;
    this.url = url;
    this.complete = true;
  }
};

// node_modules/cacheable-request/dist/types.js
var RequestError2 = class extends Error {
  static {
    __name(this, "RequestError");
  }
  constructor(error) {
    super(error.message);
    Object.defineProperties(this, Object.getOwnPropertyDescriptors(error));
  }
};
var CacheError2 = class extends Error {
  static {
    __name(this, "CacheError");
  }
  constructor(error) {
    super(error.message);
    Object.defineProperties(this, Object.getOwnPropertyDescriptors(error));
  }
};

// node_modules/cacheable-request/dist/index.js
var CacheableRequest = class {
  static {
    __name(this, "CacheableRequest");
  }
  constructor(cacheRequest, cacheAdapter) {
    this.cache = new Keyv({ namespace: "cacheable-request" });
    this.hooks = /* @__PURE__ */ new Map();
    this.request = () => (options, callback) => {
      let url;
      if (typeof options === "string") {
        url = normalizeUrlObject(parseWithWhatwg(options));
        options = {};
      } else if (options instanceof import_node_url.default.URL) {
        url = normalizeUrlObject(parseWithWhatwg(options.toString()));
        options = {};
      } else {
        const [pathname, ...searchParts] = (options.path ?? "").split("?");
        const search = searchParts.length > 0 ? `?${searchParts.join("?")}` : "";
        url = normalizeUrlObject({ ...options, pathname, search });
      }
      options = {
        headers: {},
        method: "GET",
        cache: true,
        strictTtl: false,
        automaticFailover: false,
        ...options,
        ...urlObjectToRequestOptions(url)
      };
      options.headers = Object.fromEntries(entries(options.headers).map(([key2, value]) => [
        key2.toLowerCase(),
        value
      ]));
      const ee = new import_node_events2.default();
      const normalizedUrlString = normalizeUrl(import_node_url.default.format(url), {
        stripWWW: false,
        removeTrailingSlash: false,
        stripAuthentication: false
      });
      let key = `${options.method}:${normalizedUrlString}`;
      if (options.body && options.method !== void 0 && ["POST", "PATCH", "PUT"].includes(options.method)) {
        if (options.body instanceof import_node_stream2.default.Readable) {
          options.cache = false;
        } else {
          key += `:${import_node_crypto.default.createHash("md5").update(options.body).digest("hex")}`;
        }
      }
      let revalidate = false;
      let madeRequest = false;
      const makeRequest = /* @__PURE__ */ __name((options_) => {
        madeRequest = true;
        let requestErrored = false;
        let requestErrorCallback = /* @__PURE__ */ __name(() => {
        }, "requestErrorCallback");
        const requestErrorPromise = new Promise((resolve) => {
          requestErrorCallback = /* @__PURE__ */ __name(() => {
            if (!requestErrored) {
              requestErrored = true;
              resolve();
            }
          }, "requestErrorCallback");
        });
        const handler = /* @__PURE__ */ __name(async (response) => {
          if (revalidate) {
            response.status = response.statusCode;
            const originalPolicy = import_http_cache_semantics.default.fromObject(revalidate.cachePolicy);
            const revalidatedPolicy = originalPolicy.revalidatedPolicy(options_, response);
            if (!revalidatedPolicy.modified) {
              response.resume();
              await new Promise((resolve) => {
                response.once("end", resolve);
              });
              const headers = convertHeaders(revalidatedPolicy.policy.responseHeaders());
              const originalHeaders = convertHeaders(originalPolicy.responseHeaders());
              const preserveHeaders = [
                "content-encoding",
                "content-type",
                "content-length",
                "content-language",
                "content-location",
                "etag"
              ];
              for (const headerName of preserveHeaders) {
                if (originalHeaders[headerName] !== void 0 && headers[headerName] === void 0) {
                  headers[headerName] = originalHeaders[headerName];
                }
              }
              response = new Response({
                statusCode: revalidate.statusCode,
                headers,
                body: revalidate.body,
                url: revalidate.url
              });
              response.cachePolicy = revalidatedPolicy.policy;
              response.fromCache = true;
            }
          }
          if (!response.fromCache) {
            response.cachePolicy = new import_http_cache_semantics.default(options_, response, options_);
            response.fromCache = false;
          }
          let clonedResponse;
          if (options_.cache && response.cachePolicy.storable()) {
            clonedResponse = cloneResponse(response);
            (async () => {
              try {
                const bodyPromise = getStreamAsBuffer(response);
                await Promise.race([
                  requestErrorPromise,
                  new Promise((resolve) => response.once("end", resolve)),
                  new Promise((resolve) => response.once("close", resolve))
                ]);
                const body = await bodyPromise;
                let value = {
                  url: response.url,
                  statusCode: response.fromCache ? revalidate.statusCode : response.statusCode,
                  body,
                  cachePolicy: response.cachePolicy.toObject()
                };
                let ttl2 = options_.strictTtl ? response.cachePolicy.timeToLive() : void 0;
                if (options_.maxTtl) {
                  ttl2 = ttl2 ? Math.min(ttl2, options_.maxTtl) : options_.maxTtl;
                }
                if (this.hooks.size > 0) {
                  for (const key_ of this.hooks.keys()) {
                    value = await this.runHook(key_, value, response);
                  }
                }
                await this.cache.set(key, value, ttl2);
              } catch (error) {
                ee.emit("error", new CacheError2(error));
              }
            })();
          } else if (options_.cache && revalidate) {
            (async () => {
              try {
                await this.cache.delete(key);
              } catch (error) {
                ee.emit("error", new CacheError2(error));
              }
            })();
          }
          ee.emit("response", clonedResponse ?? response);
          if (typeof callback === "function") {
            callback(clonedResponse ?? response);
          }
        }, "handler");
        try {
          const request_ = this.cacheRequest(options_, handler);
          request_.once("error", requestErrorCallback);
          request_.once("abort", requestErrorCallback);
          request_.once("destroy", requestErrorCallback);
          ee.emit("request", request_);
        } catch (error) {
          ee.emit("error", new RequestError2(error));
        }
      }, "makeRequest");
      (async () => {
        const get = /* @__PURE__ */ __name(async (options_) => {
          await Promise.resolve();
          const cacheEntry = options_.cache ? await this.cache.get(key) : void 0;
          if (cacheEntry === void 0 && !options_.forceRefresh) {
            makeRequest(options_);
            return;
          }
          const policy = import_http_cache_semantics.default.fromObject(cacheEntry.cachePolicy);
          if (policy.satisfiesWithoutRevalidation(options_) && !options_.forceRefresh) {
            const headers = convertHeaders(policy.responseHeaders());
            const bodyBuffer = cacheEntry.body;
            const body = Buffer.from(bodyBuffer);
            const response = new Response({
              statusCode: cacheEntry.statusCode,
              headers,
              body,
              url: cacheEntry.url
            });
            response.cachePolicy = policy;
            response.fromCache = true;
            ee.emit("response", response);
            if (typeof callback === "function") {
              callback(response);
            }
          } else if (policy.satisfiesWithoutRevalidation(options_) && Date.now() >= policy.timeToLive() && options_.forceRefresh) {
            await this.cache.delete(key);
            options_.headers = policy.revalidationHeaders(options_);
            makeRequest(options_);
          } else {
            revalidate = cacheEntry;
            options_.headers = policy.revalidationHeaders(options_);
            makeRequest(options_);
          }
        }, "get");
        const errorHandler = /* @__PURE__ */ __name((error) => ee.emit("error", new CacheError2(error)), "errorHandler");
        if (this.cache instanceof Keyv) {
          const cachek = this.cache;
          cachek.once("error", errorHandler);
          ee.on("error", () => {
            cachek.removeListener("error", errorHandler);
          });
          ee.on("response", () => {
            cachek.removeListener("error", errorHandler);
          });
        }
        try {
          await get(options);
        } catch (error) {
          if (options.automaticFailover && !madeRequest) {
            makeRequest(options);
          }
          ee.emit("error", new CacheError2(error));
        }
      })();
      return ee;
    };
    this.addHook = (name, function_) => {
      if (!this.hooks.has(name)) {
        this.hooks.set(name, function_);
      }
    };
    this.removeHook = (name) => this.hooks.delete(name);
    this.getHook = (name) => this.hooks.get(name);
    this.runHook = async (name, ...arguments_) => this.hooks.get(name)?.(...arguments_);
    if (cacheAdapter) {
      if (cacheAdapter instanceof Keyv) {
        this.cache = cacheAdapter;
      } else {
        this.cache = new Keyv({
          store: cacheAdapter,
          namespace: "cacheable-request"
        });
      }
    }
    this.request = this.request.bind(this);
    this.cacheRequest = cacheRequest;
  }
};
var entries = Object.entries;
var cloneResponse = /* @__PURE__ */ __name((response) => {
  const clone = new import_node_stream2.PassThrough({ autoDestroy: false });
  mimicResponse(response, clone);
  return response.pipe(clone);
}, "cloneResponse");
var urlObjectToRequestOptions = /* @__PURE__ */ __name((url) => {
  const options = { ...url };
  options.path = `${url.pathname || "/"}${url.search || ""}`;
  delete options.pathname;
  delete options.search;
  return options;
}, "urlObjectToRequestOptions");
var normalizeUrlObject = /* @__PURE__ */ __name((url) => (
  // If url was parsed by url.parse or new URL:
  // - hostname will be set
  // - host will be hostname[:port]
  // - port will be set if it was explicit in the parsed string
  // Otherwise, url was from request options:
  // - hostname or host may be set
  // - host shall not have port encoded
  {
    protocol: url.protocol,
    auth: url.auth,
    hostname: url.hostname || url.host || "localhost",
    port: url.port,
    pathname: url.pathname,
    search: url.search
  }
), "normalizeUrlObject");
var convertHeaders = /* @__PURE__ */ __name((headers) => {
  const result = [];
  for (const name of Object.keys(headers)) {
    result[name.toLowerCase()] = headers[name];
  }
  return result;
}, "convertHeaders");
var parseWithWhatwg = /* @__PURE__ */ __name((raw) => {
  const u2 = new import_node_url.URL(raw);
  return {
    protocol: u2.protocol,
    // E.g. 'https:'
    slashes: true,
    // Always true for WHATWG URLs
    /* c8 ignore next 3 */
    auth: u2.username || u2.password ? `${u2.username}:${u2.password}` : void 0,
    host: u2.host,
    // E.g. 'example.com:8080'
    port: u2.port,
    // E.g. '8080'
    hostname: u2.hostname,
    // E.g. 'example.com'
    hash: u2.hash,
    // E.g. '#quux'
    search: u2.search,
    // E.g. '?bar=baz'
    query: Object.fromEntries(u2.searchParams),
    // { bar: 'baz' }
    pathname: u2.pathname,
    // E.g. '/foo'
    path: u2.pathname + u2.search,
    // '/foo?bar=baz'
    href: u2.href
    // Full serialized URL
  };
}, "parseWithWhatwg");
var dist_default = CacheableRequest;

// node_modules/decompress-response/index.js
var import_node_stream3 = require("node:stream");
var import_node_zlib = __toESM(require("node:zlib"), 1);
var supportsZstd = typeof import_node_zlib.default.createZstdDecompress === "function";
function decompressResponse(response) {
  const contentEncoding = (response.headers["content-encoding"] || "").toLowerCase();
  const supportedEncodings = ["gzip", "deflate", "br"];
  if (supportsZstd) {
    supportedEncodings.push("zstd");
  }
  if (!supportedEncodings.includes(contentEncoding)) {
    return response;
  }
  let isEmpty = true;
  const headers = { ...response.headers };
  const finalStream = new import_node_stream3.PassThrough({
    autoDestroy: false
  });
  finalStream.once("error", () => {
    response.destroy();
  });
  function handleContentEncoding(data) {
    let decompressStream;
    if (contentEncoding === "zstd") {
      decompressStream = import_node_zlib.default.createZstdDecompress();
    } else if (contentEncoding === "br") {
      decompressStream = import_node_zlib.default.createBrotliDecompress();
    } else if (contentEncoding === "deflate" && data.length > 0 && (data[0] & 8) === 0) {
      decompressStream = import_node_zlib.default.createInflateRaw();
    } else {
      decompressStream = import_node_zlib.default.createUnzip();
    }
    decompressStream.once("error", (error) => {
      if (isEmpty && !response.readable) {
        finalStream.end();
        return;
      }
      finalStream.destroy(error);
    });
    checker.pipe(decompressStream).pipe(finalStream);
  }
  __name(handleContentEncoding, "handleContentEncoding");
  const checker = new import_node_stream3.Transform({
    transform(data, _encoding, callback) {
      if (isEmpty === false) {
        callback(null, data);
        return;
      }
      isEmpty = false;
      handleContentEncoding(data);
      callback(null, data);
    },
    flush(callback) {
      if (isEmpty) {
        finalStream.end();
      }
      callback();
    }
  });
  delete headers["content-encoding"];
  delete headers["content-length"];
  finalStream.headers = headers;
  mimicResponse(response, finalStream);
  response.pipe(checker);
  return finalStream;
}
__name(decompressResponse, "decompressResponse");

// node_modules/form-data-encoder/lib/index.js
var __typeError = /* @__PURE__ */ __name((msg) => {
  throw TypeError(msg);
}, "__typeError");
var __accessCheck = /* @__PURE__ */ __name((obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg), "__accessCheck");
var __privateGet = /* @__PURE__ */ __name((obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj)), "__privateGet");
var __privateAdd = /* @__PURE__ */ __name((obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value), "__privateAdd");
var __privateSet = /* @__PURE__ */ __name((obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value), "__privateSet");
var __privateMethod = /* @__PURE__ */ __name((obj, member, method) => (__accessCheck(obj, member, "access private method"), method), "__privateMethod");
var MAX_CHUNK_SIZE = 65536;
function* chunk(value) {
  if (value.byteLength <= MAX_CHUNK_SIZE) {
    yield value;
    return;
  }
  let offset = 0;
  while (offset < value.byteLength) {
    const size = Math.min(value.byteLength - offset, MAX_CHUNK_SIZE);
    const buffer = value.buffer.slice(offset, offset + size);
    offset += buffer.byteLength;
    yield new Uint8Array(buffer);
  }
}
__name(chunk, "chunk");
var alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
function createBoundary() {
  let size = 16;
  let res = "";
  while (size--) {
    res += alphabet[Math.random() * alphabet.length << 0];
  }
  return res;
}
__name(createBoundary, "createBoundary");
var escapeName = /* @__PURE__ */ __name((name) => String(name).replace(/\r/g, "%0D").replace(/\n/g, "%0A").replace(/"/g, "%22"), "escapeName");
var isFunction2 = /* @__PURE__ */ __name((value) => typeof value === "function", "isFunction");
var isReadableStreamFallback = /* @__PURE__ */ __name((value) => !!value && typeof value === "object" && !Array.isArray(value) && isFunction2(value.getReader), "isReadableStreamFallback");
var isAsyncIterable2 = /* @__PURE__ */ __name((value) => isFunction2(value[Symbol.asyncIterator]), "isAsyncIterable");
async function* readStream(readable) {
  const reader = readable.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    yield value;
  }
}
__name(readStream, "readStream");
async function* chunkStream(stream2) {
  for await (const value of stream2) {
    yield* chunk(value);
  }
}
__name(chunkStream, "chunkStream");
var getStreamIterator = /* @__PURE__ */ __name((source) => {
  if (isAsyncIterable2(source)) {
    return chunkStream(source);
  }
  if (isReadableStreamFallback(source)) {
    return chunkStream(readStream(source));
  }
  throw new TypeError(
    "Unsupported data source: Expected either ReadableStream or async iterable."
  );
}, "getStreamIterator");
var isFile = /* @__PURE__ */ __name((value) => Boolean(
  value && typeof value === "object" && isFunction2(value.constructor) && value[Symbol.toStringTag] === "File" && isFunction2(value.stream) && value.name != null
), "isFile");
var isFormData2 = /* @__PURE__ */ __name((value) => Boolean(
  value && isFunction2(value.constructor) && value[Symbol.toStringTag] === "FormData" && isFunction2(value.append) && isFunction2(value.getAll) && isFunction2(value.entries) && isFunction2(value[Symbol.iterator])
), "isFormData");
var getType = /* @__PURE__ */ __name((value) => Object.prototype.toString.call(value).slice(8, -1).toLowerCase(), "getType");
function isPlainObject2(value) {
  if (getType(value) !== "object") {
    return false;
  }
  const pp = Object.getPrototypeOf(value);
  if (pp === null || pp === void 0) {
    return true;
  }
  return pp.constructor?.toString?.() === Object.toString();
}
__name(isPlainObject2, "isPlainObject");
var normalizeValue = /* @__PURE__ */ __name((value) => String(value).replace(/\r|\n/g, (match, i2, str) => {
  if (match === "\r" && str[i2 + 1] !== "\n" || match === "\n" && str[i2 - 1] !== "\r") {
    return "\r\n";
  }
  return match;
}), "normalizeValue");
function getProperty(target, prop) {
  if (typeof prop === "string") {
    for (const [name, value] of Object.entries(target)) {
      if (prop.toLowerCase() === name.toLowerCase()) {
        return value;
      }
    }
  }
  return void 0;
}
__name(getProperty, "getProperty");
var proxyHeaders = /* @__PURE__ */ __name((object) => new Proxy(
  object,
  {
    get: /* @__PURE__ */ __name((target, prop) => getProperty(target, prop), "get"),
    has: /* @__PURE__ */ __name((target, prop) => getProperty(target, prop) !== void 0, "has")
  }
), "proxyHeaders");
var defaultOptions = {
  enableAdditionalHeaders: false
};
var readonlyProp = { writable: false, configurable: false };
var _CRLF;
var _CRLF_BYTES;
var _CRLF_BYTES_LENGTH;
var _DASHES;
var _encoder;
var _footer;
var _form;
var _options;
var _FormDataEncoder_instances;
var getFieldHeader_fn;
var getContentLength_fn;
var FormDataEncoder = class {
  static {
    __name(this, "FormDataEncoder");
  }
  constructor(form, boundaryOrOptions, options) {
    __privateAdd(this, _FormDataEncoder_instances);
    __privateAdd(this, _CRLF, "\r\n");
    __privateAdd(this, _CRLF_BYTES);
    __privateAdd(this, _CRLF_BYTES_LENGTH);
    __privateAdd(this, _DASHES, "-".repeat(2));
    __privateAdd(this, _encoder, new TextEncoder());
    __privateAdd(this, _footer);
    __privateAdd(this, _form);
    __privateAdd(this, _options);
    if (!isFormData2(form)) {
      throw new TypeError("Expected first argument to be a FormData instance.");
    }
    let boundary;
    if (isPlainObject2(boundaryOrOptions)) {
      options = boundaryOrOptions;
    } else {
      boundary = boundaryOrOptions;
    }
    if (!boundary) {
      boundary = `form-data-encoder-${createBoundary()}`;
    }
    if (typeof boundary !== "string") {
      throw new TypeError("Expected boundary argument to be a string.");
    }
    if (options && !isPlainObject2(options)) {
      throw new TypeError("Expected options argument to be an object.");
    }
    __privateSet(this, _form, Array.from(form.entries()));
    __privateSet(this, _options, { ...defaultOptions, ...options });
    __privateSet(this, _CRLF_BYTES, __privateGet(this, _encoder).encode(__privateGet(this, _CRLF)));
    __privateSet(this, _CRLF_BYTES_LENGTH, __privateGet(this, _CRLF_BYTES).byteLength);
    this.boundary = boundary;
    this.contentType = `multipart/form-data; boundary=${this.boundary}`;
    __privateSet(this, _footer, __privateGet(this, _encoder).encode(
      `${__privateGet(this, _DASHES)}${this.boundary}${__privateGet(this, _DASHES)}${__privateGet(this, _CRLF).repeat(2)}`
    ));
    const headers = {
      "Content-Type": this.contentType
    };
    const contentLength = __privateMethod(this, _FormDataEncoder_instances, getContentLength_fn).call(this);
    if (contentLength) {
      this.contentLength = contentLength;
      headers["Content-Length"] = contentLength;
    }
    this.headers = proxyHeaders(Object.freeze(headers));
    Object.defineProperties(this, {
      boundary: readonlyProp,
      contentType: readonlyProp,
      contentLength: readonlyProp,
      headers: readonlyProp
    });
  }
  /**
   * Creates an iterator allowing to go through form-data parts (with metadata).
   * This method **will not** read the files and **will not** split values big into smaller chunks.
   *
   * Using this method, you can convert form-data content into Blob:
   *
   * @example
   *
   * ```ts
   * import {Readable} from "stream"
   *
   * import {FormDataEncoder} from "form-data-encoder"
   *
   * import {FormData} from "formdata-polyfill/esm-min.js"
   * import {fileFrom} from "fetch-blob/form.js"
   * import {File} from "fetch-blob/file.js"
   * import {Blob} from "fetch-blob"
   *
   * import fetch from "node-fetch"
   *
   * const form = new FormData()
   *
   * form.set("field", "Just a random string")
   * form.set("file", new File(["Using files is class amazing"]))
   * form.set("fileFromPath", await fileFrom("path/to/a/file.txt"))
   *
   * const encoder = new FormDataEncoder(form)
   *
   * const options = {
   *   method: "post",
   *   body: new Blob(encoder, {type: encoder.contentType})
   * }
   *
   * const response = await fetch("https://httpbin.org/post", options)
   *
   * console.log(await response.json())
   * ```
   */
  *values() {
    for (const [name, raw] of __privateGet(this, _form)) {
      const value = isFile(raw) ? raw : __privateGet(this, _encoder).encode(normalizeValue(raw));
      yield __privateMethod(this, _FormDataEncoder_instances, getFieldHeader_fn).call(this, name, value);
      yield value;
      yield __privateGet(this, _CRLF_BYTES);
    }
    yield __privateGet(this, _footer);
  }
  /**
   * Creates an async iterator allowing to perform the encoding by portions.
   * This method reads through files and splits big values into smaller pieces (65536 bytes per each).
   *
   * @example
   *
   * ```ts
   * import {Readable} from "stream"
   *
   * import {FormData, File, fileFromPath} from "formdata-node"
   * import {FormDataEncoder} from "form-data-encoder"
   *
   * import fetch from "node-fetch"
   *
   * const form = new FormData()
   *
   * form.set("field", "Just a random string")
   * form.set("file", new File(["Using files is class amazing"], "file.txt"))
   * form.set("fileFromPath", await fileFromPath("path/to/a/file.txt"))
   *
   * const encoder = new FormDataEncoder(form)
   *
   * const options = {
   *   method: "post",
   *   headers: encoder.headers,
   *   body: Readable.from(encoder.encode()) // or Readable.from(encoder)
   * }
   *
   * const response = await fetch("https://httpbin.org/post", options)
   *
   * console.log(await response.json())
   * ```
   */
  async *encode() {
    for (const part of this.values()) {
      if (isFile(part)) {
        yield* getStreamIterator(part.stream());
      } else {
        yield* chunk(part);
      }
    }
  }
  /**
   * Creates an iterator allowing to read through the encoder data using for...of loops
   */
  [Symbol.iterator]() {
    return this.values();
  }
  /**
   * Creates an **async** iterator allowing to read through the encoder data using for-await...of loops
   */
  [Symbol.asyncIterator]() {
    return this.encode();
  }
};
_CRLF = /* @__PURE__ */ new WeakMap();
_CRLF_BYTES = /* @__PURE__ */ new WeakMap();
_CRLF_BYTES_LENGTH = /* @__PURE__ */ new WeakMap();
_DASHES = /* @__PURE__ */ new WeakMap();
_encoder = /* @__PURE__ */ new WeakMap();
_footer = /* @__PURE__ */ new WeakMap();
_form = /* @__PURE__ */ new WeakMap();
_options = /* @__PURE__ */ new WeakMap();
_FormDataEncoder_instances = /* @__PURE__ */ new WeakSet();
getFieldHeader_fn = /* @__PURE__ */ __name(function(name, value) {
  let header = "";
  header += `${__privateGet(this, _DASHES)}${this.boundary}${__privateGet(this, _CRLF)}`;
  header += `Content-Disposition: form-data; name="${escapeName(name)}"`;
  if (isFile(value)) {
    header += `; filename="${escapeName(value.name)}"${__privateGet(this, _CRLF)}`;
    header += `Content-Type: ${value.type || "application/octet-stream"}`;
  }
  if (__privateGet(this, _options).enableAdditionalHeaders === true) {
    const size = isFile(value) ? value.size : value.byteLength;
    if (size != null && !isNaN(size)) {
      header += `${__privateGet(this, _CRLF)}Content-Length: ${size}`;
    }
  }
  return __privateGet(this, _encoder).encode(`${header}${__privateGet(this, _CRLF).repeat(2)}`);
}, "getFieldHeader_fn");
getContentLength_fn = /* @__PURE__ */ __name(function() {
  let length = 0;
  for (const [name, raw] of __privateGet(this, _form)) {
    const value = isFile(raw) ? raw : __privateGet(this, _encoder).encode(normalizeValue(raw));
    const size = isFile(value) ? value.size : value.byteLength;
    if (size == null || isNaN(size)) {
      return void 0;
    }
    length += __privateMethod(this, _FormDataEncoder_instances, getFieldHeader_fn).call(this, name, value).byteLength;
    length += size;
    length += __privateGet(this, _CRLF_BYTES_LENGTH);
  }
  return String(length + __privateGet(this, _footer).byteLength);
}, "getContentLength_fn");

// node_modules/got/dist/source/core/utils/timer.js
var import_node_events3 = require("node:events");
var import_node_util = require("node:util");

// node_modules/got/dist/source/core/utils/defer-to-connect.js
function isTlsSocket(socket) {
  return "encrypted" in socket;
}
__name(isTlsSocket, "isTlsSocket");
var deferToConnect = /* @__PURE__ */ __name((socket, fn) => {
  let listeners;
  if (typeof fn === "function") {
    const connect2 = fn;
    listeners = { connect: connect2 };
  } else {
    listeners = fn;
  }
  const hasConnectListener = typeof listeners.connect === "function";
  const hasSecureConnectListener = typeof listeners.secureConnect === "function";
  const hasCloseListener = typeof listeners.close === "function";
  const onConnect = /* @__PURE__ */ __name(() => {
    if (hasConnectListener) {
      listeners.connect();
    }
    if (isTlsSocket(socket) && hasSecureConnectListener) {
      if (socket.authorized) {
        listeners.secureConnect();
      } else {
        socket.once("secureConnect", listeners.secureConnect);
      }
    }
    if (hasCloseListener) {
      socket.once("close", listeners.close);
    }
  }, "onConnect");
  if (socket.writable && !socket.connecting) {
    onConnect();
  } else if (socket.connecting) {
    socket.once("connect", onConnect);
  } else if (socket.destroyed && hasCloseListener) {
    const hadError = "_hadError" in socket ? Boolean(socket._hadError) : false;
    listeners.close(hadError);
  }
}, "deferToConnect");
var defer_to_connect_default = deferToConnect;

// node_modules/got/dist/source/core/utils/timer.js
var timer = /* @__PURE__ */ __name((request) => {
  if (request.timings) {
    return request.timings;
  }
  const timings = {
    start: Date.now(),
    socket: void 0,
    lookup: void 0,
    connect: void 0,
    secureConnect: void 0,
    upload: void 0,
    response: void 0,
    end: void 0,
    error: void 0,
    abort: void 0,
    phases: {
      wait: void 0,
      dns: void 0,
      tcp: void 0,
      tls: void 0,
      request: void 0,
      firstByte: void 0,
      download: void 0,
      total: void 0
    }
  };
  request.timings = timings;
  const handleError = /* @__PURE__ */ __name((origin) => {
    origin.once(import_node_events3.errorMonitor, () => {
      timings.error = Date.now();
      timings.phases.total = timings.error - timings.start;
    });
  }, "handleError");
  handleError(request);
  const onAbort = /* @__PURE__ */ __name(() => {
    timings.abort = Date.now();
    timings.phases.total = timings.abort - timings.start;
  }, "onAbort");
  request.prependOnceListener("abort", onAbort);
  const onSocket = /* @__PURE__ */ __name((socket) => {
    timings.socket = Date.now();
    timings.phases.wait = timings.socket - timings.start;
    if (import_node_util.types.isProxy(socket)) {
      return;
    }
    const socketAlreadyConnected = socket.writable && !socket.connecting;
    if (socketAlreadyConnected) {
      timings.lookup = timings.socket;
      timings.connect = timings.socket;
      if (socket.__initial_connection_timings__) {
        timings.phases.dns = socket.__initial_connection_timings__.dnsPhase;
        timings.phases.tcp = socket.__initial_connection_timings__.tcpPhase;
        timings.phases.tls = socket.__initial_connection_timings__.tlsPhase;
        if (timings.phases.tls !== void 0) {
          timings.secureConnect = timings.socket;
        }
      } else {
        timings.phases.dns = 0;
        timings.phases.tcp = 0;
      }
      return;
    }
    const lookupListener = /* @__PURE__ */ __name(() => {
      timings.lookup = Date.now();
      timings.phases.dns = timings.lookup - timings.socket;
    }, "lookupListener");
    socket.prependOnceListener("lookup", lookupListener);
    defer_to_connect_default(socket, {
      connect() {
        timings.connect = Date.now();
        if (timings.lookup === void 0) {
          socket.removeListener("lookup", lookupListener);
          timings.lookup = timings.socket;
          timings.phases.dns = 0;
        }
        timings.phases.tcp = timings.connect - timings.lookup;
        if (timings.phases.tcp === 0 && timings.phases.dns && timings.phases.dns > 0) {
          timings.phases.dns = 0;
        }
        if (!socket.__initial_connection_timings__) {
          socket.__initial_connection_timings__ = {
            dnsPhase: timings.phases.dns,
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- TypeScript can't prove this is defined due to callback structure
            tcpPhase: timings.phases.tcp
          };
        }
      },
      secureConnect() {
        timings.secureConnect = Date.now();
        timings.phases.tls = timings.secureConnect - timings.connect;
        if (socket.__initial_connection_timings__) {
          socket.__initial_connection_timings__.tlsPhase = timings.phases.tls;
        }
      }
    });
  }, "onSocket");
  if (request.socket) {
    onSocket(request.socket);
  } else {
    request.prependOnceListener("socket", onSocket);
  }
  const onUpload = /* @__PURE__ */ __name(() => {
    timings.upload = Date.now();
    const secureOrConnect = timings.secureConnect ?? timings.connect;
    if (secureOrConnect !== void 0) {
      timings.phases.request = timings.upload - secureOrConnect;
    }
  }, "onUpload");
  if (request.writableFinished) {
    onUpload();
  } else {
    request.prependOnceListener("finish", onUpload);
  }
  request.prependOnceListener("response", (response) => {
    timings.response = Date.now();
    timings.phases.firstByte = timings.response - timings.upload;
    response.timings = timings;
    handleError(response);
    response.prependOnceListener("end", () => {
      request.off("abort", onAbort);
      response.off("aborted", onAbort);
      if (timings.phases.total !== void 0) {
        return;
      }
      timings.end = Date.now();
      timings.phases.download = timings.end - timings.response;
      timings.phases.total = timings.end - timings.start;
    });
    response.prependOnceListener("aborted", onAbort);
  });
  return timings;
}, "timer");
var timer_default = timer;

// node_modules/got/dist/source/core/utils/get-body-size.js
var import_node_util2 = require("node:util");

// node_modules/got/dist/source/core/utils/is-form-data.js
function isFormData3(body) {
  return distribution_default.nodeStream(body) && distribution_default.function(body.getBoundary);
}
__name(isFormData3, "isFormData");

// node_modules/got/dist/source/core/utils/get-body-size.js
async function getBodySize(body, headers) {
  if (headers && "content-length" in headers) {
    return Number(headers["content-length"]);
  }
  if (!body) {
    return 0;
  }
  if (distribution_default.string(body)) {
    return new TextEncoder().encode(body).byteLength;
  }
  if (distribution_default.buffer(body)) {
    return body.length;
  }
  if (distribution_default.typedArray(body)) {
    return body.byteLength;
  }
  if (isFormData3(body)) {
    try {
      return await (0, import_node_util2.promisify)(body.getLength.bind(body))();
    } catch (error) {
      const typedError = error;
      throw new Error(`Cannot determine content-length for form-data with stream(s) of unknown length. This is a limitation of the \`form-data\` package. To fix this, either:
1. Use the \`knownLength\` option when appending streams:
   form.append('file', stream, {knownLength: 12345});
2. Switch to spec-compliant FormData (formdata-node package)
See: https://github.com/form-data/form-data#alternative-submission-methods
Original error: ${typedError.message}`);
    }
  }
  return void 0;
}
__name(getBodySize, "getBodySize");

// node_modules/got/dist/source/core/utils/proxy-events.js
function proxyEvents(from, to, events) {
  const eventFunctions = {};
  for (const event of events) {
    const eventFunction = /* @__PURE__ */ __name((...arguments_) => {
      to.emit(event, ...arguments_);
    }, "eventFunction");
    eventFunctions[event] = eventFunction;
    from.on(event, eventFunction);
  }
  return () => {
    for (const [event, eventFunction] of Object.entries(eventFunctions)) {
      from.off(event, eventFunction);
    }
  };
}
__name(proxyEvents, "proxyEvents");

// node_modules/got/dist/source/core/timed-out.js
var import_node_net = __toESM(require("node:net"), 1);

// node_modules/got/dist/source/core/utils/unhandle.js
function unhandle() {
  const handlers2 = [];
  return {
    once(origin, event, function_) {
      origin.once(event, function_);
      handlers2.push({ origin, event, fn: function_ });
    },
    unhandleAll() {
      for (const handler of handlers2) {
        const { origin, event, fn } = handler;
        origin.removeListener(event, fn);
      }
      handlers2.length = 0;
    }
  };
}
__name(unhandle, "unhandle");

// node_modules/got/dist/source/core/timed-out.js
var reentry = /* @__PURE__ */ Symbol("reentry");
var noop2 = /* @__PURE__ */ __name(() => {
}, "noop");
var TimeoutError2 = class extends Error {
  static {
    __name(this, "TimeoutError");
  }
  event;
  name = "TimeoutError";
  code = "ETIMEDOUT";
  constructor(threshold, event) {
    super(`Timeout awaiting '${event}' for ${threshold}ms`);
    this.event = event;
  }
};
function timedOut(request, delays, options) {
  if (reentry in request) {
    return noop2;
  }
  request[reentry] = true;
  const cancelers = [];
  const { once, unhandleAll } = unhandle();
  const handled = /* @__PURE__ */ new Map();
  const addTimeout = /* @__PURE__ */ __name((delay2, callback, event) => {
    const timeout = setTimeout(callback, delay2, delay2, event);
    timeout.unref?.();
    const cancel = /* @__PURE__ */ __name(() => {
      handled.set(event, true);
      clearTimeout(timeout);
    }, "cancel");
    cancelers.push(cancel);
    return cancel;
  }, "addTimeout");
  const { host, hostname } = options;
  const timeoutHandler = /* @__PURE__ */ __name((delay2, event) => {
    setTimeout(() => {
      if (!handled.has(event)) {
        request.destroy(new TimeoutError2(delay2, event));
      }
    }, 0);
  }, "timeoutHandler");
  const cancelTimeouts = /* @__PURE__ */ __name(() => {
    for (const cancel of cancelers) {
      cancel();
    }
    unhandleAll();
  }, "cancelTimeouts");
  request.once("error", (error) => {
    cancelTimeouts();
    if (request.listenerCount("error") === 0) {
      throw error;
    }
  });
  if (delays.request !== void 0) {
    const cancelTimeout = addTimeout(delays.request, timeoutHandler, "request");
    once(request, "response", (response) => {
      once(response, "end", cancelTimeout);
    });
  }
  if (delays.socket !== void 0) {
    const { socket } = delays;
    const socketTimeoutHandler = /* @__PURE__ */ __name(() => {
      timeoutHandler(socket, "socket");
    }, "socketTimeoutHandler");
    request.setTimeout(socket, socketTimeoutHandler);
    cancelers.push(() => {
      request.removeListener("timeout", socketTimeoutHandler);
    });
  }
  const hasLookup = delays.lookup !== void 0;
  const hasConnect = delays.connect !== void 0;
  const hasSecureConnect = delays.secureConnect !== void 0;
  const hasSend = delays.send !== void 0;
  if (hasLookup || hasConnect || hasSecureConnect || hasSend) {
    once(request, "socket", (socket) => {
      const { socketPath } = request;
      if (socket.connecting) {
        const hasPath = Boolean(socketPath ?? import_node_net.default.isIP(hostname ?? host ?? "") !== 0);
        if (hasLookup && !hasPath && socket.address().address === void 0) {
          const cancelTimeout = addTimeout(delays.lookup, timeoutHandler, "lookup");
          once(socket, "lookup", cancelTimeout);
        }
        if (hasConnect) {
          const timeConnect = /* @__PURE__ */ __name(() => addTimeout(delays.connect, timeoutHandler, "connect"), "timeConnect");
          if (hasPath) {
            once(socket, "connect", timeConnect());
          } else {
            once(socket, "lookup", (error) => {
              if (error === null) {
                once(socket, "connect", timeConnect());
              }
            });
          }
        }
        if (hasSecureConnect && options.protocol === "https:") {
          once(socket, "connect", () => {
            const cancelTimeout = addTimeout(delays.secureConnect, timeoutHandler, "secureConnect");
            once(socket, "secureConnect", cancelTimeout);
          });
        }
      }
      if (hasSend) {
        const timeRequest = /* @__PURE__ */ __name(() => addTimeout(delays.send, timeoutHandler, "send"), "timeRequest");
        if (socket.connecting) {
          once(socket, "connect", () => {
            once(request, "upload-complete", timeRequest());
          });
        } else {
          once(request, "upload-complete", timeRequest());
        }
      }
    });
  }
  if (delays.response !== void 0) {
    once(request, "upload-complete", () => {
      const cancelTimeout = addTimeout(delays.response, timeoutHandler, "response");
      once(request, "response", cancelTimeout);
    });
  }
  if (delays.read !== void 0) {
    once(request, "response", (response) => {
      const cancelTimeout = addTimeout(delays.read, timeoutHandler, "read");
      once(response, "end", cancelTimeout);
    });
  }
  return cancelTimeouts;
}
__name(timedOut, "timedOut");

// node_modules/got/dist/source/core/utils/url-to-options.js
function urlToOptions(url) {
  url = url;
  const options = {
    protocol: url.protocol,
    hostname: distribution_default.string(url.hostname) && url.hostname.startsWith("[") ? url.hostname.slice(1, -1) : url.hostname,
    host: url.host,
    hash: url.hash,
    search: url.search,
    pathname: url.pathname,
    href: url.href,
    path: `${url.pathname || ""}${url.search || ""}`
  };
  if (distribution_default.string(url.port) && url.port.length > 0) {
    options.port = Number(url.port);
  }
  if (url.username || url.password) {
    options.auth = `${url.username || ""}:${url.password || ""}`;
  }
  return options;
}
__name(urlToOptions, "urlToOptions");

// node_modules/got/dist/source/core/utils/weakable-map.js
var WeakableMap = class {
  static {
    __name(this, "WeakableMap");
  }
  weakMap = /* @__PURE__ */ new WeakMap();
  map = /* @__PURE__ */ new Map();
  set(key, value) {
    if (typeof key === "object") {
      this.weakMap.set(key, value);
    } else {
      this.map.set(key, value);
    }
  }
  get(key) {
    if (typeof key === "object") {
      return this.weakMap.get(key);
    }
    return this.map.get(key);
  }
  has(key) {
    if (typeof key === "object") {
      return this.weakMap.has(key);
    }
    return this.map.has(key);
  }
};

// node_modules/got/dist/source/core/calculate-retry-delay.js
var calculateRetryDelay = /* @__PURE__ */ __name(({ attemptCount, retryOptions, error, retryAfter, computedValue }) => {
  if (error.name === "RetryError") {
    return 1;
  }
  if (attemptCount > retryOptions.limit) {
    return 0;
  }
  const hasMethod = retryOptions.methods.includes(error.options.method);
  const hasErrorCode = retryOptions.errorCodes.includes(error.code);
  const hasStatusCode = error.response && retryOptions.statusCodes.includes(error.response.statusCode);
  if (!hasMethod || !hasErrorCode && !hasStatusCode) {
    return 0;
  }
  if (error.response) {
    if (retryAfter) {
      if (retryAfter > computedValue) {
        return 0;
      }
      return retryAfter;
    }
    if (error.response.statusCode === 413) {
      return 0;
    }
  }
  const noise = Math.random() * retryOptions.noise;
  return Math.min(2 ** (attemptCount - 1) * 1e3, retryOptions.backoffLimit) + noise;
}, "calculateRetryDelay");
var calculate_retry_delay_default = calculateRetryDelay;

// node_modules/got/dist/source/core/options.js
var import_node_process = __toESM(require("node:process"), 1);
var import_node_util4 = require("node:util");
var import_node_tls = require("node:tls");
var import_node_https = __toESM(require("node:https"), 1);
var import_node_http = __toESM(require("node:http"), 1);

// node_modules/cacheable-lookup/source/index.js
var import_node_dns = require("node:dns");
var import_node_util3 = require("node:util");
var import_node_os = __toESM(require("node:os"), 1);
var { Resolver: AsyncResolver } = import_node_dns.promises;
var kCacheableLookupCreateConnection = /* @__PURE__ */ Symbol("cacheableLookupCreateConnection");
var kCacheableLookupInstance = /* @__PURE__ */ Symbol("cacheableLookupInstance");
var kExpires = /* @__PURE__ */ Symbol("expires");
var supportsALL = typeof import_node_dns.ALL === "number";
var verifyAgent = /* @__PURE__ */ __name((agent) => {
  if (!(agent && typeof agent.createConnection === "function")) {
    throw new Error("Expected an Agent instance as the first argument");
  }
}, "verifyAgent");
var map4to6 = /* @__PURE__ */ __name((entries2) => {
  for (const entry of entries2) {
    if (entry.family === 6) {
      continue;
    }
    entry.address = `::ffff:${entry.address}`;
    entry.family = 6;
  }
}, "map4to6");
var getIfaceInfo = /* @__PURE__ */ __name(() => {
  let has4 = false;
  let has6 = false;
  for (const device of Object.values(import_node_os.default.networkInterfaces())) {
    for (const iface of device) {
      if (iface.internal) {
        continue;
      }
      if (iface.family === "IPv6") {
        has6 = true;
      } else {
        has4 = true;
      }
      if (has4 && has6) {
        return { has4, has6 };
      }
    }
  }
  return { has4, has6 };
}, "getIfaceInfo");
var isIterable2 = /* @__PURE__ */ __name((map) => {
  return Symbol.iterator in map;
}, "isIterable");
var ignoreNoResultErrors = /* @__PURE__ */ __name((dnsPromise) => {
  return dnsPromise.catch((error) => {
    if (error.code === "ENODATA" || error.code === "ENOTFOUND" || error.code === "ENOENT") {
      return [];
    }
    throw error;
  });
}, "ignoreNoResultErrors");
var ttl = { ttl: true };
var all = { all: true };
var all4 = { all: true, family: 4 };
var all6 = { all: true, family: 6 };
var CacheableLookup = class {
  static {
    __name(this, "CacheableLookup");
  }
  constructor({
    cache = /* @__PURE__ */ new Map(),
    maxTtl = Infinity,
    fallbackDuration = 3600,
    errorTtl = 0.15,
    resolver = new AsyncResolver(),
    lookup = import_node_dns.lookup
  } = {}) {
    this.maxTtl = maxTtl;
    this.errorTtl = errorTtl;
    this._cache = cache;
    this._resolver = resolver;
    this._dnsLookup = lookup && (0, import_node_util3.promisify)(lookup);
    this.stats = {
      cache: 0,
      query: 0
    };
    if (this._resolver instanceof AsyncResolver) {
      this._resolve4 = this._resolver.resolve4.bind(this._resolver);
      this._resolve6 = this._resolver.resolve6.bind(this._resolver);
    } else {
      this._resolve4 = (0, import_node_util3.promisify)(this._resolver.resolve4.bind(this._resolver));
      this._resolve6 = (0, import_node_util3.promisify)(this._resolver.resolve6.bind(this._resolver));
    }
    this._iface = getIfaceInfo();
    this._pending = {};
    this._nextRemovalTime = false;
    this._hostnamesToFallback = /* @__PURE__ */ new Set();
    this.fallbackDuration = fallbackDuration;
    if (fallbackDuration > 0) {
      const interval = setInterval(() => {
        this._hostnamesToFallback.clear();
      }, fallbackDuration * 1e3);
      if (interval.unref) {
        interval.unref();
      }
      this._fallbackInterval = interval;
    }
    this.lookup = this.lookup.bind(this);
    this.lookupAsync = this.lookupAsync.bind(this);
  }
  set servers(servers) {
    this.clear();
    this._resolver.setServers(servers);
  }
  get servers() {
    return this._resolver.getServers();
  }
  lookup(hostname, options, callback) {
    if (typeof options === "function") {
      callback = options;
      options = {};
    } else if (typeof options === "number") {
      options = {
        family: options
      };
    }
    if (!callback) {
      throw new Error("Callback must be a function.");
    }
    this.lookupAsync(hostname, options).then((result) => {
      if (options.all) {
        callback(null, result);
      } else {
        callback(null, result.address, result.family, result.expires, result.ttl, result.source);
      }
    }, callback);
  }
  async lookupAsync(hostname, options = {}) {
    if (typeof options === "number") {
      options = {
        family: options
      };
    }
    let cached = await this.query(hostname);
    if (options.family === 6) {
      const filtered = cached.filter((entry) => entry.family === 6);
      if (options.hints & import_node_dns.V4MAPPED) {
        if (supportsALL && options.hints & import_node_dns.ALL || filtered.length === 0) {
          map4to6(cached);
        } else {
          cached = filtered;
        }
      } else {
        cached = filtered;
      }
    } else if (options.family === 4) {
      cached = cached.filter((entry) => entry.family === 4);
    }
    if (options.hints & import_node_dns.ADDRCONFIG) {
      const { _iface } = this;
      cached = cached.filter((entry) => entry.family === 6 ? _iface.has6 : _iface.has4);
    }
    if (cached.length === 0) {
      const error = new Error(`cacheableLookup ENOTFOUND ${hostname}`);
      error.code = "ENOTFOUND";
      error.hostname = hostname;
      throw error;
    }
    if (options.all) {
      return cached;
    }
    return cached[0];
  }
  async query(hostname) {
    let source = "cache";
    let cached = await this._cache.get(hostname);
    if (cached) {
      this.stats.cache++;
    }
    if (!cached) {
      const pending = this._pending[hostname];
      if (pending) {
        this.stats.cache++;
        cached = await pending;
      } else {
        source = "query";
        const newPromise = this.queryAndCache(hostname);
        this._pending[hostname] = newPromise;
        this.stats.query++;
        try {
          cached = await newPromise;
        } finally {
          delete this._pending[hostname];
        }
      }
    }
    cached = cached.map((entry) => {
      return { ...entry, source };
    });
    return cached;
  }
  async _resolve(hostname) {
    const [A, AAAA] = await Promise.all([
      ignoreNoResultErrors(this._resolve4(hostname, ttl)),
      ignoreNoResultErrors(this._resolve6(hostname, ttl))
    ]);
    let aTtl = 0;
    let aaaaTtl = 0;
    let cacheTtl = 0;
    const now = Date.now();
    for (const entry of A) {
      entry.family = 4;
      entry.expires = now + entry.ttl * 1e3;
      aTtl = Math.max(aTtl, entry.ttl);
    }
    for (const entry of AAAA) {
      entry.family = 6;
      entry.expires = now + entry.ttl * 1e3;
      aaaaTtl = Math.max(aaaaTtl, entry.ttl);
    }
    if (A.length > 0) {
      if (AAAA.length > 0) {
        cacheTtl = Math.min(aTtl, aaaaTtl);
      } else {
        cacheTtl = aTtl;
      }
    } else {
      cacheTtl = aaaaTtl;
    }
    return {
      entries: [
        ...A,
        ...AAAA
      ],
      cacheTtl
    };
  }
  async _lookup(hostname) {
    try {
      const [A, AAAA] = await Promise.all([
        // Passing {all: true} doesn't return all IPv4 and IPv6 entries.
        // See https://github.com/szmarczak/cacheable-lookup/issues/42
        ignoreNoResultErrors(this._dnsLookup(hostname, all4)),
        ignoreNoResultErrors(this._dnsLookup(hostname, all6))
      ]);
      return {
        entries: [
          ...A,
          ...AAAA
        ],
        cacheTtl: 0
      };
    } catch {
      return {
        entries: [],
        cacheTtl: 0
      };
    }
  }
  async _set(hostname, data, cacheTtl) {
    if (this.maxTtl > 0 && cacheTtl > 0) {
      cacheTtl = Math.min(cacheTtl, this.maxTtl) * 1e3;
      data[kExpires] = Date.now() + cacheTtl;
      try {
        await this._cache.set(hostname, data, cacheTtl);
      } catch (error) {
        this.lookupAsync = async () => {
          const cacheError = new Error("Cache Error. Please recreate the CacheableLookup instance.");
          cacheError.cause = error;
          throw cacheError;
        };
      }
      if (isIterable2(this._cache)) {
        this._tick(cacheTtl);
      }
    }
  }
  async queryAndCache(hostname) {
    if (this._hostnamesToFallback.has(hostname)) {
      return this._dnsLookup(hostname, all);
    }
    let query = await this._resolve(hostname);
    if (query.entries.length === 0 && this._dnsLookup) {
      query = await this._lookup(hostname);
      if (query.entries.length !== 0 && this.fallbackDuration > 0) {
        this._hostnamesToFallback.add(hostname);
      }
    }
    const cacheTtl = query.entries.length === 0 ? this.errorTtl : query.cacheTtl;
    await this._set(hostname, query.entries, cacheTtl);
    return query.entries;
  }
  _tick(ms) {
    const nextRemovalTime = this._nextRemovalTime;
    if (!nextRemovalTime || ms < nextRemovalTime) {
      clearTimeout(this._removalTimeout);
      this._nextRemovalTime = ms;
      this._removalTimeout = setTimeout(() => {
        this._nextRemovalTime = false;
        let nextExpiry = Infinity;
        const now = Date.now();
        for (const [hostname, entries2] of this._cache) {
          const expires = entries2[kExpires];
          if (now >= expires) {
            this._cache.delete(hostname);
          } else if (expires < nextExpiry) {
            nextExpiry = expires;
          }
        }
        if (nextExpiry !== Infinity) {
          this._tick(nextExpiry - now);
        }
      }, ms);
      if (this._removalTimeout.unref) {
        this._removalTimeout.unref();
      }
    }
  }
  install(agent) {
    verifyAgent(agent);
    if (kCacheableLookupCreateConnection in agent) {
      throw new Error("CacheableLookup has been already installed");
    }
    agent[kCacheableLookupCreateConnection] = agent.createConnection;
    agent[kCacheableLookupInstance] = this;
    agent.createConnection = (options, callback) => {
      if (!("lookup" in options)) {
        options.lookup = this.lookup;
      }
      return agent[kCacheableLookupCreateConnection](options, callback);
    };
  }
  uninstall(agent) {
    verifyAgent(agent);
    if (agent[kCacheableLookupCreateConnection]) {
      if (agent[kCacheableLookupInstance] !== this) {
        throw new Error("The agent is not owned by this CacheableLookup instance");
      }
      agent.createConnection = agent[kCacheableLookupCreateConnection];
      delete agent[kCacheableLookupCreateConnection];
      delete agent[kCacheableLookupInstance];
    }
  }
  updateInterfaceInfo() {
    const { _iface } = this;
    this._iface = getIfaceInfo();
    if (_iface.has4 && !this._iface.has4 || _iface.has6 && !this._iface.has6) {
      this._cache.clear();
    }
  }
  clear(hostname) {
    if (hostname) {
      this._cache.delete(hostname);
      return;
    }
    this._cache.clear();
  }
};

// node_modules/got/dist/source/core/options.js
var import_http2_wrapper = __toESM(require_source(), 1);

// node_modules/got/dist/source/core/parse-link-header.js
function parseLinkHeader(link) {
  const parsed = [];
  const items = link.split(",");
  for (const item of items) {
    const [rawUriReference, ...rawLinkParameters] = item.split(";");
    const trimmedUriReference = rawUriReference.trim();
    if (trimmedUriReference[0] !== "<" || trimmedUriReference.at(-1) !== ">") {
      throw new Error(`Invalid format of the Link header reference: ${trimmedUriReference}`);
    }
    const reference = trimmedUriReference.slice(1, -1);
    const parameters = {};
    if (rawLinkParameters.length === 0) {
      throw new Error(`Unexpected end of Link header parameters: ${rawLinkParameters.join(";")}`);
    }
    for (const rawParameter of rawLinkParameters) {
      const trimmedRawParameter = rawParameter.trim();
      const center = trimmedRawParameter.indexOf("=");
      if (center === -1) {
        throw new Error(`Failed to parse Link header: ${link}`);
      }
      const name = trimmedRawParameter.slice(0, center).trim();
      const value = trimmedRawParameter.slice(center + 1).trim();
      parameters[name] = value;
    }
    parsed.push({
      reference,
      parameters
    });
  }
  return parsed;
}
__name(parseLinkHeader, "parseLinkHeader");

// node_modules/got/dist/source/core/options.js
var [major, minor] = import_node_process.default.versions.node.split(".").map(Number);
function wrapAssertionWithContext(optionName, assertionFn) {
  try {
    assertionFn();
  } catch (error) {
    if (error instanceof Error) {
      error.message = `Option '${optionName}': ${error.message}`;
    }
    throw error;
  }
}
__name(wrapAssertionWithContext, "wrapAssertionWithContext");
function assertAny2(optionName, validators, value) {
  wrapAssertionWithContext(optionName, () => {
    assert.any(validators, value);
  });
}
__name(assertAny2, "assertAny");
function assertPlainObject2(optionName, value) {
  wrapAssertionWithContext(optionName, () => {
    assert.plainObject(value);
  });
}
__name(assertPlainObject2, "assertPlainObject");
function validateSearchParameters(searchParameters) {
  for (const key in searchParameters) {
    const value = searchParameters[key];
    assertAny2(`searchParams.${key}`, [distribution_default.string, distribution_default.number, distribution_default.boolean, distribution_default.null, distribution_default.undefined], value);
  }
}
__name(validateSearchParameters, "validateSearchParameters");
var globalCache = /* @__PURE__ */ new Map();
var globalDnsCache;
var getGlobalDnsCache = /* @__PURE__ */ __name(() => {
  if (globalDnsCache) {
    return globalDnsCache;
  }
  globalDnsCache = new CacheableLookup();
  return globalDnsCache;
}, "getGlobalDnsCache");
var wrapQuickLruIfNeeded = /* @__PURE__ */ __name((value) => {
  if (value?.[Symbol.toStringTag] === "QuickLRU" && typeof value.evict === "function") {
    return {
      get(key) {
        return value.get(key);
      },
      set(key, cacheValue, ttl2) {
        if (ttl2 === void 0) {
          value.set(key, cacheValue);
        } else {
          value.set(key, cacheValue, { maxAge: ttl2 });
        }
        return true;
      },
      delete(key) {
        return value.delete(key);
      },
      clear() {
        return value.clear();
      },
      has(key) {
        return value.has(key);
      }
    };
  }
  return value;
}, "wrapQuickLruIfNeeded");
var defaultInternals = {
  request: void 0,
  agent: {
    http: void 0,
    https: void 0,
    http2: void 0
  },
  h2session: void 0,
  decompress: true,
  timeout: {
    connect: void 0,
    lookup: void 0,
    read: void 0,
    request: void 0,
    response: void 0,
    secureConnect: void 0,
    send: void 0,
    socket: void 0
  },
  prefixUrl: "",
  body: void 0,
  form: void 0,
  json: void 0,
  cookieJar: void 0,
  ignoreInvalidCookies: false,
  searchParams: void 0,
  dnsLookup: void 0,
  dnsCache: void 0,
  context: {},
  hooks: {
    init: [],
    beforeRequest: [],
    beforeError: [],
    beforeRedirect: [],
    beforeRetry: [],
    beforeCache: [],
    afterResponse: []
  },
  followRedirect: true,
  maxRedirects: 10,
  cache: void 0,
  throwHttpErrors: true,
  username: "",
  password: "",
  http2: false,
  allowGetBody: false,
  copyPipedHeaders: true,
  headers: {
    "user-agent": "got (https://github.com/sindresorhus/got)"
  },
  methodRewriting: false,
  dnsLookupIpVersion: void 0,
  parseJson: JSON.parse,
  stringifyJson: JSON.stringify,
  retry: {
    limit: 2,
    methods: [
      "GET",
      "PUT",
      "HEAD",
      "DELETE",
      "OPTIONS",
      "TRACE"
    ],
    statusCodes: [
      408,
      413,
      429,
      500,
      502,
      503,
      504,
      521,
      522,
      524
    ],
    errorCodes: [
      "ETIMEDOUT",
      "ECONNRESET",
      "EADDRINUSE",
      "ECONNREFUSED",
      "EPIPE",
      "ENOTFOUND",
      "ENETUNREACH",
      "EAI_AGAIN"
    ],
    maxRetryAfter: void 0,
    calculateDelay: /* @__PURE__ */ __name(({ computedValue }) => computedValue, "calculateDelay"),
    backoffLimit: Number.POSITIVE_INFINITY,
    noise: 100,
    // TODO: Change default to `true` in the next major version to fix https://github.com/sindresorhus/got/issues/2243
    enforceRetryRules: false
  },
  localAddress: void 0,
  method: "GET",
  createConnection: void 0,
  cacheOptions: {
    shared: void 0,
    cacheHeuristic: void 0,
    immutableMinTimeToLive: void 0,
    ignoreCargoCult: void 0
  },
  https: {
    alpnProtocols: void 0,
    rejectUnauthorized: void 0,
    checkServerIdentity: void 0,
    serverName: void 0,
    certificateAuthority: void 0,
    key: void 0,
    certificate: void 0,
    passphrase: void 0,
    pfx: void 0,
    ciphers: void 0,
    honorCipherOrder: void 0,
    minVersion: void 0,
    maxVersion: void 0,
    signatureAlgorithms: void 0,
    tlsSessionLifetime: void 0,
    dhparam: void 0,
    ecdhCurve: void 0,
    certificateRevocationLists: void 0,
    secureOptions: void 0
  },
  encoding: void 0,
  resolveBodyOnly: false,
  isStream: false,
  responseType: "text",
  url: void 0,
  pagination: {
    transform(response) {
      if (response.request.options.responseType === "json") {
        return response.body;
      }
      return JSON.parse(response.body);
    },
    paginate({ response }) {
      const rawLinkHeader = response.headers.link;
      if (typeof rawLinkHeader !== "string" || rawLinkHeader.trim() === "") {
        return false;
      }
      const parsed = parseLinkHeader(rawLinkHeader);
      const next = parsed.find((entry) => entry.parameters.rel === "next" || entry.parameters.rel === '"next"');
      if (next) {
        return {
          url: new URL(next.reference, response.url)
        };
      }
      return false;
    },
    filter: /* @__PURE__ */ __name(() => true, "filter"),
    shouldContinue: /* @__PURE__ */ __name(() => true, "shouldContinue"),
    countLimit: Number.POSITIVE_INFINITY,
    backoff: 0,
    requestLimit: 1e4,
    stackAllItems: false
  },
  setHost: true,
  maxHeaderSize: void 0,
  signal: void 0,
  enableUnixSockets: false,
  strictContentLength: false
};
var cloneInternals = /* @__PURE__ */ __name((internals) => {
  const { hooks: hooks2, retry } = internals;
  const result = {
    ...internals,
    context: { ...internals.context },
    cacheOptions: { ...internals.cacheOptions },
    https: { ...internals.https },
    agent: { ...internals.agent },
    headers: { ...internals.headers },
    retry: {
      ...retry,
      errorCodes: [...retry.errorCodes],
      methods: [...retry.methods],
      statusCodes: [...retry.statusCodes]
    },
    timeout: { ...internals.timeout },
    hooks: {
      init: [...hooks2.init],
      beforeRequest: [...hooks2.beforeRequest],
      beforeError: [...hooks2.beforeError],
      beforeRedirect: [...hooks2.beforeRedirect],
      beforeRetry: [...hooks2.beforeRetry],
      beforeCache: [...hooks2.beforeCache],
      afterResponse: [...hooks2.afterResponse]
    },
    searchParams: internals.searchParams ? new URLSearchParams(internals.searchParams) : void 0,
    pagination: { ...internals.pagination }
  };
  return result;
}, "cloneInternals");
var cloneRaw = /* @__PURE__ */ __name((raw) => {
  const { hooks: hooks2, retry } = raw;
  const result = { ...raw };
  if (distribution_default.object(raw.context)) {
    result.context = { ...raw.context };
  }
  if (distribution_default.object(raw.cacheOptions)) {
    result.cacheOptions = { ...raw.cacheOptions };
  }
  if (distribution_default.object(raw.https)) {
    result.https = { ...raw.https };
  }
  if (distribution_default.object(raw.cacheOptions)) {
    result.cacheOptions = { ...result.cacheOptions };
  }
  if (distribution_default.object(raw.agent)) {
    result.agent = { ...raw.agent };
  }
  if (distribution_default.object(raw.headers)) {
    result.headers = { ...raw.headers };
  }
  if (distribution_default.object(retry)) {
    result.retry = { ...retry };
    if (distribution_default.array(retry.errorCodes)) {
      result.retry.errorCodes = [...retry.errorCodes];
    }
    if (distribution_default.array(retry.methods)) {
      result.retry.methods = [...retry.methods];
    }
    if (distribution_default.array(retry.statusCodes)) {
      result.retry.statusCodes = [...retry.statusCodes];
    }
  }
  if (distribution_default.object(raw.timeout)) {
    result.timeout = { ...raw.timeout };
  }
  if (distribution_default.object(hooks2)) {
    result.hooks = {
      ...hooks2
    };
    if (distribution_default.array(hooks2.init)) {
      result.hooks.init = [...hooks2.init];
    }
    if (distribution_default.array(hooks2.beforeRequest)) {
      result.hooks.beforeRequest = [...hooks2.beforeRequest];
    }
    if (distribution_default.array(hooks2.beforeError)) {
      result.hooks.beforeError = [...hooks2.beforeError];
    }
    if (distribution_default.array(hooks2.beforeRedirect)) {
      result.hooks.beforeRedirect = [...hooks2.beforeRedirect];
    }
    if (distribution_default.array(hooks2.beforeRetry)) {
      result.hooks.beforeRetry = [...hooks2.beforeRetry];
    }
    if (distribution_default.array(hooks2.beforeCache)) {
      result.hooks.beforeCache = [...hooks2.beforeCache];
    }
    if (distribution_default.array(hooks2.afterResponse)) {
      result.hooks.afterResponse = [...hooks2.afterResponse];
    }
  }
  if (raw.searchParams) {
    if (distribution_default.string(raw.searchParams)) {
      result.searchParams = raw.searchParams;
    } else if (raw.searchParams instanceof URLSearchParams) {
      result.searchParams = new URLSearchParams(raw.searchParams);
    } else if (distribution_default.object(raw.searchParams)) {
      result.searchParams = { ...raw.searchParams };
    }
  }
  if (distribution_default.object(raw.pagination)) {
    result.pagination = { ...raw.pagination };
  }
  return result;
}, "cloneRaw");
var getHttp2TimeoutOption = /* @__PURE__ */ __name((internals) => {
  const delays = [internals.timeout.socket, internals.timeout.connect, internals.timeout.lookup, internals.timeout.request, internals.timeout.secureConnect].filter((delay2) => typeof delay2 === "number");
  if (delays.length > 0) {
    return Math.min(...delays);
  }
  return void 0;
}, "getHttp2TimeoutOption");
var init = /* @__PURE__ */ __name((options, withOptions, self2) => {
  const initHooks = options.hooks?.init;
  if (initHooks) {
    for (const hook of initHooks) {
      hook(withOptions, self2);
    }
  }
}, "init");
var Options = class _Options {
  static {
    __name(this, "Options");
  }
  _unixOptions;
  _internals;
  _merging = false;
  _init;
  constructor(input, options, defaults3) {
    assertAny2("input", [distribution_default.string, distribution_default.urlInstance, distribution_default.object, distribution_default.undefined], input);
    assertAny2("options", [distribution_default.object, distribution_default.undefined], options);
    assertAny2("defaults", [distribution_default.object, distribution_default.undefined], defaults3);
    if (input instanceof _Options || options instanceof _Options) {
      throw new TypeError("The defaults must be passed as the third argument");
    }
    this._internals = cloneInternals(defaults3?._internals ?? defaults3 ?? defaultInternals);
    this._init = [...defaults3?._init ?? []];
    try {
      if (distribution_default.plainObject(input)) {
        try {
          this.merge(input);
          this.merge(options);
        } finally {
          this.url = input.url;
        }
      } else {
        try {
          this.merge(options);
        } finally {
          if (options?.url !== void 0) {
            if (input === void 0) {
              this.url = options.url;
            } else {
              throw new TypeError("The `url` option is mutually exclusive with the `input` argument");
            }
          } else if (input !== void 0) {
            this.url = input;
          }
        }
      }
    } catch (error) {
      error.options = this;
      throw error;
    }
  }
  merge(options) {
    if (!options) {
      return;
    }
    if (options instanceof _Options) {
      const initArray = [...options._init];
      for (const init3 of initArray) {
        this.merge(init3);
      }
      return;
    }
    options = cloneRaw(options);
    init(this, options, this);
    init(options, options, this);
    this._merging = true;
    if ("isStream" in options) {
      this.isStream = options.isStream;
    }
    try {
      let push = false;
      for (const key in options) {
        if (key === "mutableDefaults" || key === "handlers") {
          continue;
        }
        if (key === "url") {
          continue;
        }
        if (key === "preserveHooks") {
          continue;
        }
        if (!(key in this)) {
          throw new Error(`Unexpected option: ${key}`);
        }
        const value = options[key];
        if (value === void 0) {
          continue;
        }
        this[key] = value;
        push = true;
      }
      if (push) {
        this._init.push(options);
      }
    } finally {
      this._merging = false;
    }
  }
  /**
      Custom request function.
      The main purpose of this is to [support HTTP2 using a wrapper](https://github.com/szmarczak/http2-wrapper).
  
      @default http.request | https.request
      */
  get request() {
    return this._internals.request;
  }
  set request(value) {
    assertAny2("request", [distribution_default.function, distribution_default.undefined], value);
    this._internals.request = value;
  }
  /**
      An object representing `http`, `https` and `http2` keys for [`http.Agent`](https://nodejs.org/api/http.html#http_class_http_agent), [`https.Agent`](https://nodejs.org/api/https.html#https_class_https_agent) and [`http2wrapper.Agent`](https://github.com/szmarczak/http2-wrapper#new-http2agentoptions) instance.
      This is necessary because a request to one protocol might redirect to another.
      In such a scenario, Got will switch over to the right protocol agent for you.
  
      If a key is not present, it will default to a global agent.
  
      @example
      ```
      import got from 'got';
      import HttpAgent from 'agentkeepalive';
  
      const {HttpsAgent} = HttpAgent;
  
      await got('https://sindresorhus.com', {
          agent: {
              http: new HttpAgent(),
              https: new HttpsAgent()
          }
      });
      ```
      */
  get agent() {
    return this._internals.agent;
  }
  set agent(value) {
    assertPlainObject2("agent", value);
    for (const key in value) {
      if (!(key in this._internals.agent)) {
        throw new TypeError(`Unexpected agent option: ${key}`);
      }
      assertAny2(`agent.${key}`, [distribution_default.object, distribution_default.undefined, (v) => v === false], value[key]);
    }
    if (this._merging) {
      Object.assign(this._internals.agent, value);
    } else {
      this._internals.agent = { ...value };
    }
  }
  get h2session() {
    return this._internals.h2session;
  }
  set h2session(value) {
    this._internals.h2session = value;
  }
  /**
      Decompress the response automatically.
  
      This will set the `accept-encoding` header to `gzip, deflate, br` unless you set it yourself.
  
      If this is disabled, a compressed response is returned as a `Buffer`.
      This may be useful if you want to handle decompression yourself or stream the raw compressed data.
  
      @default true
      */
  get decompress() {
    return this._internals.decompress;
  }
  set decompress(value) {
    assert.boolean(value);
    this._internals.decompress = value;
  }
  /**
      Milliseconds to wait for the server to end the response before aborting the request with `got.TimeoutError` error (a.k.a. `request` property).
      By default, there's no timeout.
  
      This also accepts an `object` with the following fields to constrain the duration of each phase of the request lifecycle:
  
      - `lookup` starts when a socket is assigned and ends when the hostname has been resolved.
          Does not apply when using a Unix domain socket.
      - `connect` starts when `lookup` completes (or when the socket is assigned if lookup does not apply to the request) and ends when the socket is connected.
      - `secureConnect` starts when `connect` completes and ends when the handshaking process completes (HTTPS only).
      - `socket` starts when the socket is connected. See [request.setTimeout](https://nodejs.org/api/http.html#http_request_settimeout_timeout_callback).
      - `response` starts when the request has been written to the socket and ends when the response headers are received.
      - `send` starts when the socket is connected and ends with the request has been written to the socket.
      - `request` starts when the request is initiated and ends when the response's end event fires.
      */
  get timeout() {
    return this._internals.timeout;
  }
  set timeout(value) {
    assertPlainObject2("timeout", value);
    for (const key in value) {
      if (!(key in this._internals.timeout)) {
        throw new Error(`Unexpected timeout option: ${key}`);
      }
      assertAny2(`timeout.${key}`, [distribution_default.number, distribution_default.undefined], value[key]);
    }
    if (this._merging) {
      Object.assign(this._internals.timeout, value);
    } else {
      this._internals.timeout = { ...value };
    }
  }
  /**
      When specified, `prefixUrl` will be prepended to `url`.
      The prefix can be any valid URL, either relative or absolute.
      A trailing slash `/` is optional - one will be added automatically.
  
      __Note__: `prefixUrl` will be ignored if the `url` argument is a URL instance.
  
      __Note__: Leading slashes in `input` are disallowed when using this option to enforce consistency and avoid confusion.
      For example, when the prefix URL is `https://example.com/foo` and the input is `/bar`, there's ambiguity whether the resulting URL would become `https://example.com/foo/bar` or `https://example.com/bar`.
      The latter is used by browsers.
  
      __Tip__: Useful when used with `got.extend()` to create niche-specific Got instances.
  
      __Tip__: You can change `prefixUrl` using hooks as long as the URL still includes the `prefixUrl`.
      If the URL doesn't include it anymore, it will throw.
  
      @example
      ```
      import got from 'got';
  
      await got('unicorn', {prefixUrl: 'https://cats.com'});
      //=> 'https://cats.com/unicorn'
  
      const instance = got.extend({
          prefixUrl: 'https://google.com'
      });
  
      await instance('unicorn', {
          hooks: {
              beforeRequest: [
                  options => {
                      options.prefixUrl = 'https://cats.com';
                  }
              ]
          }
      });
      //=> 'https://cats.com/unicorn'
      ```
      */
  get prefixUrl() {
    return this._internals.prefixUrl;
  }
  set prefixUrl(value) {
    assertAny2("prefixUrl", [distribution_default.string, distribution_default.urlInstance], value);
    if (value === "") {
      this._internals.prefixUrl = "";
      return;
    }
    value = value.toString();
    if (!value.endsWith("/")) {
      value += "/";
    }
    if (this._internals.prefixUrl && this._internals.url) {
      const { href } = this._internals.url;
      this._internals.url.href = value + href.slice(this._internals.prefixUrl.length);
    }
    this._internals.prefixUrl = value;
  }
  /**
      __Note #1__: The `body` option cannot be used with the `json` or `form` option.
  
      __Note #2__: If you provide this option, `got.stream()` will be read-only.
  
      __Note #3__: If you provide a payload with the `GET` or `HEAD` method, it will throw a `TypeError` unless the method is `GET` and the `allowGetBody` option is set to `true`.
  
      __Note #4__: This option is not enumerable and will not be merged with the instance defaults.
  
      The `content-length` header will be automatically set if `body` is a `string` / `Buffer` / typed array ([`Uint8Array`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array), etc.) / [`FormData`](https://developer.mozilla.org/en-US/docs/Web/API/FormData) / [`form-data` instance](https://github.com/form-data/form-data), and `content-length` and `transfer-encoding` are not manually set in `options.headers`.
  
      Since Got 12, the `content-length` is not automatically set when `body` is a `fs.createReadStream`.
  
      You can use `Iterable` and `AsyncIterable` objects as request body, including Web [`ReadableStream`](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStream):
  
      @example
      ```
      import got from 'got';
  
      // Using an async generator
      async function* generateData() {
          yield 'Hello, ';
          yield 'world!';
      }
  
      await got.post('https://httpbin.org/anything', {
          body: generateData()
      });
      ```
      */
  get body() {
    return this._internals.body;
  }
  set body(value) {
    assertAny2("body", [distribution_default.string, distribution_default.buffer, distribution_default.nodeStream, distribution_default.generator, distribution_default.asyncGenerator, distribution_default.iterable, distribution_default.asyncIterable, isFormData2, distribution_default.typedArray, distribution_default.undefined], value);
    if (distribution_default.nodeStream(value)) {
      assert.truthy(value.readable);
    }
    if (value !== void 0) {
      assert.undefined(this._internals.form);
      assert.undefined(this._internals.json);
    }
    this._internals.body = value;
  }
  /**
      The form body is converted to a query string using [`(new URLSearchParams(object)).toString()`](https://nodejs.org/api/url.html#url_constructor_new_urlsearchparams_obj).
  
      If the `Content-Type` header is not present, it will be set to `application/x-www-form-urlencoded`.
  
      __Note #1__: If you provide this option, `got.stream()` will be read-only.
  
      __Note #2__: This option is not enumerable and will not be merged with the instance defaults.
      */
  get form() {
    return this._internals.form;
  }
  set form(value) {
    assertAny2("form", [distribution_default.plainObject, distribution_default.undefined], value);
    if (value !== void 0) {
      assert.undefined(this._internals.body);
      assert.undefined(this._internals.json);
    }
    this._internals.form = value;
  }
  /**
      JSON request body. If the `content-type` header is not set, it will be set to `application/json`.
  
      __Important__: This option only affects the request body you send to the server. To parse the response as JSON, you must either call `.json()` on the promise or set `responseType: 'json'` in the options.
  
      __Note #1__: If you provide this option, `got.stream()` will be read-only.
  
      __Note #2__: This option is not enumerable and will not be merged with the instance defaults.
      */
  get json() {
    return this._internals.json;
  }
  set json(value) {
    if (value !== void 0) {
      assert.undefined(this._internals.body);
      assert.undefined(this._internals.form);
    }
    this._internals.json = value;
  }
  /**
      The URL to request, as a string, a [`https.request` options object](https://nodejs.org/api/https.html#https_https_request_options_callback), or a [WHATWG `URL`](https://nodejs.org/api/url.html#url_class_url).
  
      Properties from `options` will override properties in the parsed `url`.
  
      If no protocol is specified, it will throw a `TypeError`.
  
      __Note__: The query string is **not** parsed as search params.
  
      @example
      ```
      await got('https://example.com/?query=a b'); //=> https://example.com/?query=a%20b
      await got('https://example.com/', {searchParams: {query: 'a b'}}); //=> https://example.com/?query=a+b
  
      // The query string is overridden by `searchParams`
      await got('https://example.com/?query=a b', {searchParams: {query: 'a b'}}); //=> https://example.com/?query=a+b
      ```
      */
  get url() {
    return this._internals.url;
  }
  set url(value) {
    assertAny2("url", [distribution_default.string, distribution_default.urlInstance, distribution_default.undefined], value);
    if (value === void 0) {
      this._internals.url = void 0;
      return;
    }
    if (distribution_default.string(value) && value.startsWith("/")) {
      throw new Error("`url` must not start with a slash");
    }
    const valueString = value.toString();
    const isAbsolute = distribution_default.urlInstance(value) || /^[a-z][a-z\d+.-]*:\/\//i.test(valueString);
    const urlString = isAbsolute ? valueString : `${this.prefixUrl}${valueString}`;
    const url = new URL(urlString);
    this._internals.url = url;
    if (url.protocol === "unix:") {
      url.href = `http://unix${url.pathname}${url.search}`;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      const error = new Error(`Unsupported protocol: ${url.protocol}`);
      error.code = "ERR_UNSUPPORTED_PROTOCOL";
      throw error;
    }
    if (this._internals.username) {
      url.username = this._internals.username;
      this._internals.username = "";
    }
    if (this._internals.password) {
      url.password = this._internals.password;
      this._internals.password = "";
    }
    if (this._internals.searchParams) {
      url.search = this._internals.searchParams.toString();
      this._internals.searchParams = void 0;
    }
    if (url.hostname === "unix") {
      if (!this._internals.enableUnixSockets) {
        throw new Error("Using UNIX domain sockets but option `enableUnixSockets` is not enabled");
      }
      const matches = /(?<socketPath>.+?):(?<path>.+)/.exec(`${url.pathname}${url.search}`);
      if (matches?.groups) {
        const { socketPath, path: path2 } = matches.groups;
        this._unixOptions = {
          socketPath,
          path: path2,
          host: ""
        };
      } else {
        this._unixOptions = void 0;
      }
      return;
    }
    this._unixOptions = void 0;
  }
  /**
      Cookie support. You don't have to care about parsing or how to store them.
  
      __Note__: If you provide this option, `options.headers.cookie` will be overridden.
      */
  get cookieJar() {
    return this._internals.cookieJar;
  }
  set cookieJar(value) {
    assertAny2("cookieJar", [distribution_default.object, distribution_default.undefined], value);
    if (value === void 0) {
      this._internals.cookieJar = void 0;
      return;
    }
    let { setCookie, getCookieString } = value;
    assert.function(setCookie);
    assert.function(getCookieString);
    if (setCookie.length === 4 && getCookieString.length === 0) {
      setCookie = (0, import_node_util4.promisify)(setCookie.bind(value));
      getCookieString = (0, import_node_util4.promisify)(getCookieString.bind(value));
      this._internals.cookieJar = {
        setCookie,
        getCookieString
      };
    } else {
      this._internals.cookieJar = value;
    }
  }
  /**
      You can abort the `request` using [`AbortController`](https://developer.mozilla.org/en-US/docs/Web/API/AbortController).
  
      @example
      ```
      import got from 'got';
  
      const abortController = new AbortController();
  
      const request = got('https://httpbin.org/anything', {
          signal: abortController.signal
      });
  
      setTimeout(() => {
          abortController.abort();
      }, 100);
      ```
      */
  get signal() {
    return this._internals.signal;
  }
  set signal(value) {
    assert.object(value);
    this._internals.signal = value;
  }
  /**
      Ignore invalid cookies instead of throwing an error.
      Only useful when the `cookieJar` option has been set. Not recommended.
  
      @default false
      */
  get ignoreInvalidCookies() {
    return this._internals.ignoreInvalidCookies;
  }
  set ignoreInvalidCookies(value) {
    assert.boolean(value);
    this._internals.ignoreInvalidCookies = value;
  }
  /**
      Query string that will be added to the request URL.
      This will override the query string in `url`.
  
      If you need to pass in an array, you can do it using a `URLSearchParams` instance.
  
      @example
      ```
      import got from 'got';
  
      const searchParams = new URLSearchParams([['key', 'a'], ['key', 'b']]);
  
      await got('https://example.com', {searchParams});
  
      console.log(searchParams.toString());
      //=> 'key=a&key=b'
      ```
      */
  get searchParams() {
    if (this._internals.url) {
      return this._internals.url.searchParams;
    }
    if (this._internals.searchParams === void 0) {
      this._internals.searchParams = new URLSearchParams();
    }
    return this._internals.searchParams;
  }
  set searchParams(value) {
    assertAny2("searchParams", [distribution_default.string, distribution_default.object, distribution_default.undefined], value);
    const url = this._internals.url;
    if (value === void 0) {
      this._internals.searchParams = void 0;
      if (url) {
        url.search = "";
      }
      return;
    }
    const searchParameters = this.searchParams;
    let updated;
    if (distribution_default.string(value)) {
      updated = new URLSearchParams(value);
    } else if (value instanceof URLSearchParams) {
      updated = value;
    } else {
      validateSearchParameters(value);
      updated = new URLSearchParams();
      for (const key in value) {
        const entry = value[key];
        if (entry === null) {
          updated.append(key, "");
        } else if (entry === void 0) {
          searchParameters.delete(key);
        } else {
          updated.append(key, entry);
        }
      }
    }
    if (this._merging) {
      for (const key of updated.keys()) {
        searchParameters.delete(key);
      }
      for (const [key, value2] of updated) {
        searchParameters.append(key, value2);
      }
    } else if (url) {
      url.search = searchParameters.toString();
    } else {
      this._internals.searchParams = searchParameters;
    }
  }
  get searchParameters() {
    throw new Error("The `searchParameters` option does not exist. Use `searchParams` instead.");
  }
  set searchParameters(_value) {
    throw new Error("The `searchParameters` option does not exist. Use `searchParams` instead.");
  }
  get dnsLookup() {
    return this._internals.dnsLookup;
  }
  set dnsLookup(value) {
    assertAny2("dnsLookup", [distribution_default.function, distribution_default.undefined], value);
    this._internals.dnsLookup = value;
  }
  /**
      An instance of [`CacheableLookup`](https://github.com/szmarczak/cacheable-lookup) used for making DNS lookups.
      Useful when making lots of requests to different *public* hostnames.
  
      `CacheableLookup` uses `dns.resolver4(..)` and `dns.resolver6(...)` under the hood and fall backs to `dns.lookup(...)` when the first two fail, which may lead to additional delay.
  
      __Note__: This should stay disabled when making requests to internal hostnames such as `localhost`, `database.local` etc.
  
      @default false
      */
  get dnsCache() {
    return this._internals.dnsCache;
  }
  set dnsCache(value) {
    assertAny2("dnsCache", [distribution_default.object, distribution_default.boolean, distribution_default.undefined], value);
    if (value === true) {
      this._internals.dnsCache = getGlobalDnsCache();
    } else if (value === false) {
      this._internals.dnsCache = void 0;
    } else {
      this._internals.dnsCache = value;
    }
  }
  /**
      User data. `context` is shallow merged and enumerable. If it contains non-enumerable properties they will NOT be merged.
  
      @example
      ```
      import got from 'got';
  
      const instance = got.extend({
          hooks: {
              beforeRequest: [
                  options => {
                      if (!options.context || !options.context.token) {
                          throw new Error('Token required');
                      }
  
                      options.headers.token = options.context.token;
                  }
              ]
          }
      });
  
      const context = {
          token: 'secret'
      };
  
      const response = await instance('https://httpbin.org/headers', {context});
  
      // Let's see the headers
      console.log(response.body);
      ```
      */
  get context() {
    return this._internals.context;
  }
  set context(value) {
    assert.object(value);
    if (this._merging) {
      Object.assign(this._internals.context, value);
    } else {
      this._internals.context = { ...value };
    }
  }
  /**
  Hooks allow modifications during the request lifecycle.
  Hook functions may be async and are run serially.
  */
  get hooks() {
    return this._internals.hooks;
  }
  set hooks(value) {
    assert.object(value);
    for (const knownHookEvent in value) {
      if (!(knownHookEvent in this._internals.hooks)) {
        throw new Error(`Unexpected hook event: ${knownHookEvent}`);
      }
      const typedKnownHookEvent = knownHookEvent;
      const hooks2 = value[typedKnownHookEvent];
      assertAny2(`hooks.${knownHookEvent}`, [distribution_default.array, distribution_default.undefined], hooks2);
      if (hooks2) {
        for (const hook of hooks2) {
          assert.function(hook);
        }
      }
      if (this._merging) {
        if (hooks2) {
          this._internals.hooks[typedKnownHookEvent].push(...hooks2);
        }
      } else {
        if (!hooks2) {
          throw new Error(`Missing hook event: ${knownHookEvent}`);
        }
        this._internals.hooks[knownHookEvent] = [...hooks2];
      }
    }
  }
  /**
      Whether redirect responses should be followed automatically.
  
      Optionally, pass a function to dynamically decide based on the response object.
  
      Note that if a `303` is sent by the server in response to any request type (`POST`, `DELETE`, etc.), Got will automatically request the resource pointed to in the location header via `GET`.
      This is in accordance with [the spec](https://tools.ietf.org/html/rfc7231#section-6.4.4). You can optionally turn on this behavior also for other redirect codes - see `methodRewriting`.
  
      @default true
      */
  get followRedirect() {
    return this._internals.followRedirect;
  }
  set followRedirect(value) {
    assertAny2("followRedirect", [distribution_default.boolean, distribution_default.function], value);
    this._internals.followRedirect = value;
  }
  get followRedirects() {
    throw new TypeError("The `followRedirects` option does not exist. Use `followRedirect` instead.");
  }
  set followRedirects(_value) {
    throw new TypeError("The `followRedirects` option does not exist. Use `followRedirect` instead.");
  }
  /**
      If exceeded, the request will be aborted and a `MaxRedirectsError` will be thrown.
  
      @default 10
      */
  get maxRedirects() {
    return this._internals.maxRedirects;
  }
  set maxRedirects(value) {
    assert.number(value);
    this._internals.maxRedirects = value;
  }
  /**
      A cache adapter instance for storing cached response data.
  
      @default false
      */
  get cache() {
    return this._internals.cache;
  }
  set cache(value) {
    assertAny2("cache", [distribution_default.object, distribution_default.string, distribution_default.boolean, distribution_default.undefined], value);
    if (value === true) {
      this._internals.cache = globalCache;
    } else if (value === false) {
      this._internals.cache = void 0;
    } else {
      this._internals.cache = wrapQuickLruIfNeeded(value);
    }
  }
  /**
      Determines if a `got.HTTPError` is thrown for unsuccessful responses.
  
      If this is disabled, requests that encounter an error status code will be resolved with the `response` instead of throwing.
      This may be useful if you are checking for resource availability and are expecting error responses.
  
      @default true
      */
  get throwHttpErrors() {
    return this._internals.throwHttpErrors;
  }
  set throwHttpErrors(value) {
    assert.boolean(value);
    this._internals.throwHttpErrors = value;
  }
  get username() {
    const url = this._internals.url;
    const value = url ? url.username : this._internals.username;
    return decodeURIComponent(value);
  }
  set username(value) {
    assert.string(value);
    const url = this._internals.url;
    const fixedValue = encodeURIComponent(value);
    if (url) {
      url.username = fixedValue;
    } else {
      this._internals.username = fixedValue;
    }
  }
  get password() {
    const url = this._internals.url;
    const value = url ? url.password : this._internals.password;
    return decodeURIComponent(value);
  }
  set password(value) {
    assert.string(value);
    const url = this._internals.url;
    const fixedValue = encodeURIComponent(value);
    if (url) {
      url.password = fixedValue;
    } else {
      this._internals.password = fixedValue;
    }
  }
  /**
      If set to `true`, Got will additionally accept HTTP2 requests.
  
      It will choose either HTTP/1.1 or HTTP/2 depending on the ALPN protocol.
  
      __Note__: This option requires Node.js 15.10.0 or newer as HTTP/2 support on older Node.js versions is very buggy.
  
      __Note__: Overriding `options.request` will disable HTTP2 support.
  
      @default false
  
      @example
      ```
      import got from 'got';
  
      const {headers} = await got('https://nghttp2.org/httpbin/anything', {http2: true});
  
      console.log(headers.via);
      //=> '2 nghttpx'
      ```
      */
  get http2() {
    return this._internals.http2;
  }
  set http2(value) {
    assert.boolean(value);
    this._internals.http2 = value;
  }
  /**
      Set this to `true` to allow sending body for the `GET` method.
      However, the [HTTP/2 specification](https://tools.ietf.org/html/rfc7540#section-8.1.3) says that `An HTTP GET request includes request header fields and no payload body`, therefore when using the HTTP/2 protocol this option will have no effect.
      This option is only meant to interact with non-compliant servers when you have no other choice.
  
      __Note__: The [RFC 7231](https://tools.ietf.org/html/rfc7231#section-4.3.1) doesn't specify any particular behavior for the GET method having a payload, therefore __it's considered an [anti-pattern](https://en.wikipedia.org/wiki/Anti-pattern)__.
  
      @default false
      */
  get allowGetBody() {
    return this._internals.allowGetBody;
  }
  set allowGetBody(value) {
    assert.boolean(value);
    this._internals.allowGetBody = value;
  }
  /**
      Automatically copy headers from piped streams.
  
      When piping a request into a Got stream (e.g., `request.pipe(got.stream(url))`), this controls whether headers from the source stream are automatically merged into the Got request headers.
  
      Note: Piped headers overwrite any explicitly set headers with the same name. To override this, either set `copyPipedHeaders` to `false` and manually copy safe headers, or use a `beforeRequest` hook to force specific header values after piping.
  
      Useful for proxy scenarios, but you may want to disable this to filter out headers like `Host`, `Connection`, `Authorization`, etc.
  
      @default true
  
      @example
      ```
      import got from 'got';
      import {pipeline} from 'node:stream/promises';
  
      // Disable automatic header copying and manually copy only safe headers
      server.get('/proxy', async (request, response) => {
          const gotStream = got.stream('https://example.com', {
              copyPipedHeaders: false,
              headers: {
                  'user-agent': request.headers['user-agent'],
                  'accept': request.headers['accept'],
                  // Explicitly NOT copying host, connection, authorization, etc.
              }
          });
  
          await pipeline(request, gotStream, response);
      });
      ```
  
      @example
      ```
      import got from 'got';
  
      // Override piped headers using beforeRequest hook
      const gotStream = got.stream('https://example.com', {
          hooks: {
              beforeRequest: [
                  options => {
                      // Force specific header values after piping
                      options.headers.host = 'example.com';
                      delete options.headers.authorization;
                  }
              ]
          }
      });
      ```
      */
  get copyPipedHeaders() {
    return this._internals.copyPipedHeaders;
  }
  set copyPipedHeaders(value) {
    assert.boolean(value);
    this._internals.copyPipedHeaders = value;
  }
  /**
      Request headers.
  
      Existing headers will be overwritten. Headers set to `undefined` will be omitted.
  
      @default {}
      */
  get headers() {
    return this._internals.headers;
  }
  set headers(value) {
    assertPlainObject2("headers", value);
    if (this._merging) {
      Object.assign(this._internals.headers, lowercaseKeys(value));
    } else {
      this._internals.headers = lowercaseKeys(value);
    }
  }
  /**
      Specifies if the HTTP request method should be [rewritten as `GET`](https://tools.ietf.org/html/rfc7231#section-6.4) on redirects.
  
      As the [specification](https://tools.ietf.org/html/rfc7231#section-6.4) prefers to rewrite the HTTP method only on `303` responses, this is Got's default behavior.
      Setting `methodRewriting` to `true` will also rewrite `301` and `302` responses, as allowed by the spec. This is the behavior followed by `curl` and browsers.
  
      __Note__: Got never performs method rewriting on `307` and `308` responses, as this is [explicitly prohibited by the specification](https://www.rfc-editor.org/rfc/rfc7231#section-6.4.7).
  
      @default false
      */
  get methodRewriting() {
    return this._internals.methodRewriting;
  }
  set methodRewriting(value) {
    assert.boolean(value);
    this._internals.methodRewriting = value;
  }
  /**
      Indicates which DNS record family to use.
  
      Values:
      - `undefined`: IPv4 (if present) or IPv6
      - `4`: Only IPv4
      - `6`: Only IPv6
  
      @default undefined
      */
  get dnsLookupIpVersion() {
    return this._internals.dnsLookupIpVersion;
  }
  set dnsLookupIpVersion(value) {
    if (value !== void 0 && value !== 4 && value !== 6) {
      throw new TypeError(`Invalid DNS lookup IP version: ${value}`);
    }
    this._internals.dnsLookupIpVersion = value;
  }
  /**
      A function used to parse JSON responses.
  
      @example
      ```
      import got from 'got';
      import Bourne from '@hapi/bourne';
  
      const parsed = await got('https://example.com', {
          parseJson: text => Bourne.parse(text)
      }).json();
  
      console.log(parsed);
      ```
      */
  get parseJson() {
    return this._internals.parseJson;
  }
  set parseJson(value) {
    assert.function(value);
    this._internals.parseJson = value;
  }
  /**
      A function used to stringify the body of JSON requests.
  
      @example
      ```
      import got from 'got';
  
      await got.post('https://example.com', {
          stringifyJson: object => JSON.stringify(object, (key, value) => {
              if (key.startsWith('_')) {
                  return;
              }
  
              return value;
          }),
          json: {
              some: 'payload',
              _ignoreMe: 1234
          }
      });
      ```
  
      @example
      ```
      import got from 'got';
  
      await got.post('https://example.com', {
          stringifyJson: object => JSON.stringify(object, (key, value) => {
              if (typeof value === 'number') {
                  return value.toString();
              }
  
              return value;
          }),
          json: {
              some: 'payload',
              number: 1
          }
      });
      ```
      */
  get stringifyJson() {
    return this._internals.stringifyJson;
  }
  set stringifyJson(value) {
    assert.function(value);
    this._internals.stringifyJson = value;
  }
  /**
      An object representing `limit`, `calculateDelay`, `methods`, `statusCodes`, `maxRetryAfter` and `errorCodes` fields for maximum retry count, retry handler, allowed methods, allowed status codes, maximum [`Retry-After`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Retry-After) time and allowed error codes.
  
      Delays between retries counts with function `1000 * Math.pow(2, retry) + Math.random() * 100`, where `retry` is attempt number (starts from 1).
  
      The `calculateDelay` property is a `function` that receives an object with `attemptCount`, `retryOptions`, `error` and `computedValue` properties for current retry count, the retry options, error and default computed value.
      The function must return a delay in milliseconds (or a Promise resolving with it) (`0` return value cancels retry).
  
      The `enforceRetryRules` property is a `boolean` that, when set to `true`, enforces the `limit`, `methods`, `statusCodes`, and `errorCodes` options before calling `calculateDelay`. Your `calculateDelay` function is only invoked when a retry is allowed based on these criteria. When `false` (default), `calculateDelay` receives the computed value but can override all retry logic.
  
      __Note:__ When `enforceRetryRules` is `false`, you must check `computedValue` in your `calculateDelay` function to respect the default retry logic. When `true`, the retry rules are enforced automatically.
  
      By default, it retries *only* on the specified methods, status codes, and on these network errors:
  
      - `ETIMEDOUT`: One of the [timeout](#timeout) limits were reached.
      - `ECONNRESET`: Connection was forcibly closed by a peer.
      - `EADDRINUSE`: Could not bind to any free port.
      - `ECONNREFUSED`: Connection was refused by the server.
      - `EPIPE`: The remote side of the stream being written has been closed.
      - `ENOTFOUND`: Couldn't resolve the hostname to an IP address.
      - `ENETUNREACH`: No internet connection.
      - `EAI_AGAIN`: DNS lookup timed out.
  
      __Note__: If `maxRetryAfter` is set to `undefined`, it will use `options.timeout`.
      __Note__: If [`Retry-After`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Retry-After) header is greater than `maxRetryAfter`, it will cancel the request.
      */
  get retry() {
    return this._internals.retry;
  }
  set retry(value) {
    assertPlainObject2("retry", value);
    assertAny2("retry.calculateDelay", [distribution_default.function, distribution_default.undefined], value.calculateDelay);
    assertAny2("retry.maxRetryAfter", [distribution_default.number, distribution_default.undefined], value.maxRetryAfter);
    assertAny2("retry.limit", [distribution_default.number, distribution_default.undefined], value.limit);
    assertAny2("retry.methods", [distribution_default.array, distribution_default.undefined], value.methods);
    assertAny2("retry.statusCodes", [distribution_default.array, distribution_default.undefined], value.statusCodes);
    assertAny2("retry.errorCodes", [distribution_default.array, distribution_default.undefined], value.errorCodes);
    assertAny2("retry.noise", [distribution_default.number, distribution_default.undefined], value.noise);
    assertAny2("retry.enforceRetryRules", [distribution_default.boolean, distribution_default.undefined], value.enforceRetryRules);
    if (value.noise && Math.abs(value.noise) > 100) {
      throw new Error(`The maximum acceptable retry noise is +/- 100ms, got ${value.noise}`);
    }
    for (const key in value) {
      if (!(key in this._internals.retry)) {
        throw new Error(`Unexpected retry option: ${key}`);
      }
    }
    if (this._merging) {
      Object.assign(this._internals.retry, value);
    } else {
      this._internals.retry = { ...value };
    }
    const { retry } = this._internals;
    retry.methods = [...new Set(retry.methods.map((method) => method.toUpperCase()))];
    retry.statusCodes = [...new Set(retry.statusCodes)];
    retry.errorCodes = [...new Set(retry.errorCodes)];
  }
  /**
      From `http.RequestOptions`.
  
      The IP address used to send the request from.
      */
  get localAddress() {
    return this._internals.localAddress;
  }
  set localAddress(value) {
    assertAny2("localAddress", [distribution_default.string, distribution_default.undefined], value);
    this._internals.localAddress = value;
  }
  /**
      The HTTP method used to make the request.
  
      @default 'GET'
      */
  get method() {
    return this._internals.method;
  }
  set method(value) {
    assert.string(value);
    this._internals.method = value.toUpperCase();
  }
  get createConnection() {
    return this._internals.createConnection;
  }
  set createConnection(value) {
    assertAny2("createConnection", [distribution_default.function, distribution_default.undefined], value);
    this._internals.createConnection = value;
  }
  /**
      From `http-cache-semantics`
  
      @default {}
      */
  get cacheOptions() {
    return this._internals.cacheOptions;
  }
  set cacheOptions(value) {
    assertPlainObject2("cacheOptions", value);
    assertAny2("cacheOptions.shared", [distribution_default.boolean, distribution_default.undefined], value.shared);
    assertAny2("cacheOptions.cacheHeuristic", [distribution_default.number, distribution_default.undefined], value.cacheHeuristic);
    assertAny2("cacheOptions.immutableMinTimeToLive", [distribution_default.number, distribution_default.undefined], value.immutableMinTimeToLive);
    assertAny2("cacheOptions.ignoreCargoCult", [distribution_default.boolean, distribution_default.undefined], value.ignoreCargoCult);
    for (const key in value) {
      if (!(key in this._internals.cacheOptions)) {
        throw new Error(`Cache option \`${key}\` does not exist`);
      }
    }
    if (this._merging) {
      Object.assign(this._internals.cacheOptions, value);
    } else {
      this._internals.cacheOptions = { ...value };
    }
  }
  /**
  Options for the advanced HTTPS API.
  */
  get https() {
    return this._internals.https;
  }
  set https(value) {
    assertPlainObject2("https", value);
    assertAny2("https.rejectUnauthorized", [distribution_default.boolean, distribution_default.undefined], value.rejectUnauthorized);
    assertAny2("https.checkServerIdentity", [distribution_default.function, distribution_default.undefined], value.checkServerIdentity);
    assertAny2("https.serverName", [distribution_default.string, distribution_default.undefined], value.serverName);
    assertAny2("https.certificateAuthority", [distribution_default.string, distribution_default.object, distribution_default.array, distribution_default.undefined], value.certificateAuthority);
    assertAny2("https.key", [distribution_default.string, distribution_default.object, distribution_default.array, distribution_default.undefined], value.key);
    assertAny2("https.certificate", [distribution_default.string, distribution_default.object, distribution_default.array, distribution_default.undefined], value.certificate);
    assertAny2("https.passphrase", [distribution_default.string, distribution_default.undefined], value.passphrase);
    assertAny2("https.pfx", [distribution_default.string, distribution_default.buffer, distribution_default.array, distribution_default.undefined], value.pfx);
    assertAny2("https.alpnProtocols", [distribution_default.array, distribution_default.undefined], value.alpnProtocols);
    assertAny2("https.ciphers", [distribution_default.string, distribution_default.undefined], value.ciphers);
    assertAny2("https.dhparam", [distribution_default.string, distribution_default.buffer, distribution_default.undefined], value.dhparam);
    assertAny2("https.signatureAlgorithms", [distribution_default.string, distribution_default.undefined], value.signatureAlgorithms);
    assertAny2("https.minVersion", [distribution_default.string, distribution_default.undefined], value.minVersion);
    assertAny2("https.maxVersion", [distribution_default.string, distribution_default.undefined], value.maxVersion);
    assertAny2("https.honorCipherOrder", [distribution_default.boolean, distribution_default.undefined], value.honorCipherOrder);
    assertAny2("https.tlsSessionLifetime", [distribution_default.number, distribution_default.undefined], value.tlsSessionLifetime);
    assertAny2("https.ecdhCurve", [distribution_default.string, distribution_default.undefined], value.ecdhCurve);
    assertAny2("https.certificateRevocationLists", [distribution_default.string, distribution_default.buffer, distribution_default.array, distribution_default.undefined], value.certificateRevocationLists);
    assertAny2("https.secureOptions", [distribution_default.number, distribution_default.undefined], value.secureOptions);
    for (const key in value) {
      if (!(key in this._internals.https)) {
        throw new Error(`HTTPS option \`${key}\` does not exist`);
      }
    }
    if (this._merging) {
      Object.assign(this._internals.https, value);
    } else {
      this._internals.https = { ...value };
    }
  }
  /**
      [Encoding](https://nodejs.org/api/buffer.html#buffer_buffers_and_character_encodings) to be used on `setEncoding` of the response data.
  
      To get a [`Buffer`](https://nodejs.org/api/buffer.html), you need to set `responseType` to `buffer` instead.
      Don't set this option to `null`.
  
      __Note__: This doesn't affect streams! Instead, you need to do `got.stream(...).setEncoding(encoding)`.
  
      @default 'utf-8'
      */
  get encoding() {
    return this._internals.encoding;
  }
  set encoding(value) {
    if (value === null) {
      throw new TypeError("To get a Buffer, set `options.responseType` to `buffer` instead");
    }
    assertAny2("encoding", [distribution_default.string, distribution_default.undefined], value);
    this._internals.encoding = value;
  }
  /**
      When set to `true` the promise will return the Response body instead of the Response object.
  
      @default false
      */
  get resolveBodyOnly() {
    return this._internals.resolveBodyOnly;
  }
  set resolveBodyOnly(value) {
    assert.boolean(value);
    this._internals.resolveBodyOnly = value;
  }
  /**
      Returns a `Stream` instead of a `Promise`.
      This is equivalent to calling `got.stream(url, options?)`.
  
      @default false
      */
  get isStream() {
    return this._internals.isStream;
  }
  set isStream(value) {
    assert.boolean(value);
    this._internals.isStream = value;
  }
  /**
      The parsing method.
  
      The promise also has `.text()`, `.json()` and `.buffer()` methods which return another Got promise for the parsed body.
  
      It's like setting the options to `{responseType: 'json', resolveBodyOnly: true}` but without affecting the main Got promise.
  
      __Note__: When using streams, this option is ignored.
  
      @example
      ```
      const responsePromise = got(url);
      const bufferPromise = responsePromise.buffer();
      const jsonPromise = responsePromise.json();
  
      const [response, buffer, json] = Promise.all([responsePromise, bufferPromise, jsonPromise]);
      // `response` is an instance of Got Response
      // `buffer` is an instance of Buffer
      // `json` is an object
      ```
  
      @example
      ```
      // This
      const body = await got(url).json();
  
      // is semantically the same as this
      const body = await got(url, {responseType: 'json', resolveBodyOnly: true});
      ```
      */
  get responseType() {
    return this._internals.responseType;
  }
  set responseType(value) {
    if (value === void 0) {
      this._internals.responseType = "text";
      return;
    }
    if (value !== "text" && value !== "buffer" && value !== "json") {
      throw new Error(`Invalid \`responseType\` option: ${value}`);
    }
    this._internals.responseType = value;
  }
  get pagination() {
    return this._internals.pagination;
  }
  set pagination(value) {
    assert.object(value);
    if (this._merging) {
      Object.assign(this._internals.pagination, value);
    } else {
      this._internals.pagination = value;
    }
  }
  get auth() {
    throw new Error("Parameter `auth` is deprecated. Use `username` / `password` instead.");
  }
  set auth(_value) {
    throw new Error("Parameter `auth` is deprecated. Use `username` / `password` instead.");
  }
  get setHost() {
    return this._internals.setHost;
  }
  set setHost(value) {
    assert.boolean(value);
    this._internals.setHost = value;
  }
  get maxHeaderSize() {
    return this._internals.maxHeaderSize;
  }
  set maxHeaderSize(value) {
    assertAny2("maxHeaderSize", [distribution_default.number, distribution_default.undefined], value);
    this._internals.maxHeaderSize = value;
  }
  get enableUnixSockets() {
    return this._internals.enableUnixSockets;
  }
  set enableUnixSockets(value) {
    assert.boolean(value);
    this._internals.enableUnixSockets = value;
  }
  /**
      Throw an error if the server response's `content-length` header value doesn't match the number of bytes received.
  
      This is useful for detecting truncated responses and follows RFC 9112 requirements for message completeness.
  
      __Note__: Responses without a `content-length` header are not validated.
      __Note__: When enabled and validation fails, a `ReadError` with code `ERR_HTTP_CONTENT_LENGTH_MISMATCH` will be thrown.
  
      @default false
      */
  get strictContentLength() {
    return this._internals.strictContentLength;
  }
  set strictContentLength(value) {
    assert.boolean(value);
    this._internals.strictContentLength = value;
  }
  // eslint-disable-next-line @typescript-eslint/naming-convention
  toJSON() {
    return { ...this._internals };
  }
  [/* @__PURE__ */ Symbol.for("nodejs.util.inspect.custom")](_depth, options) {
    return (0, import_node_util4.inspect)(this._internals, options);
  }
  createNativeRequestOptions() {
    const internals = this._internals;
    const url = internals.url;
    let agent;
    if (url.protocol === "https:") {
      if (internals.http2) {
        agent = {
          ...internals.agent,
          http2: internals.agent.http2 ?? import_http2_wrapper.default.globalAgent
        };
      } else {
        agent = internals.agent.https;
      }
    } else {
      agent = internals.agent.http;
    }
    const { https: https4 } = internals;
    let { pfx } = https4;
    if (distribution_default.array(pfx) && distribution_default.plainObject(pfx[0])) {
      pfx = pfx.map((object) => ({
        buf: object.buffer,
        passphrase: object.passphrase
      }));
    }
    return {
      ...internals.cacheOptions,
      ...this._unixOptions,
      // HTTPS options
      // eslint-disable-next-line @typescript-eslint/naming-convention
      ALPNProtocols: https4.alpnProtocols,
      ca: https4.certificateAuthority,
      cert: https4.certificate,
      key: https4.key,
      passphrase: https4.passphrase,
      pfx: https4.pfx,
      rejectUnauthorized: https4.rejectUnauthorized,
      checkServerIdentity: https4.checkServerIdentity ?? import_node_tls.checkServerIdentity,
      servername: https4.serverName,
      ciphers: https4.ciphers,
      honorCipherOrder: https4.honorCipherOrder,
      minVersion: https4.minVersion,
      maxVersion: https4.maxVersion,
      sigalgs: https4.signatureAlgorithms,
      sessionTimeout: https4.tlsSessionLifetime,
      dhparam: https4.dhparam,
      ecdhCurve: https4.ecdhCurve,
      crl: https4.certificateRevocationLists,
      secureOptions: https4.secureOptions,
      // HTTP options
      lookup: internals.dnsLookup ?? internals.dnsCache?.lookup,
      family: internals.dnsLookupIpVersion,
      agent,
      setHost: internals.setHost,
      method: internals.method,
      maxHeaderSize: internals.maxHeaderSize,
      localAddress: internals.localAddress,
      headers: internals.headers,
      createConnection: internals.createConnection,
      timeout: internals.http2 ? getHttp2TimeoutOption(internals) : void 0,
      // HTTP/2 options
      h2session: internals.h2session
    };
  }
  getRequestFunction() {
    const url = this._internals.url;
    const { request } = this._internals;
    if (!request && url) {
      return this.getFallbackRequestFunction();
    }
    return request;
  }
  getFallbackRequestFunction() {
    const url = this._internals.url;
    if (!url) {
      return;
    }
    if (url.protocol === "https:") {
      if (this._internals.http2) {
        if (major < 15 || major === 15 && minor < 10) {
          const error = new Error("To use the `http2` option, install Node.js 15.10.0 or above");
          error.code = "EUNSUPPORTED";
          throw error;
        }
        return import_http2_wrapper.default.auto;
      }
      return import_node_https.default.request;
    }
    return import_node_http.default.request;
  }
  freeze() {
    const options = this._internals;
    Object.freeze(options);
    Object.freeze(options.hooks);
    Object.freeze(options.hooks.afterResponse);
    Object.freeze(options.hooks.beforeError);
    Object.freeze(options.hooks.beforeRedirect);
    Object.freeze(options.hooks.beforeRequest);
    Object.freeze(options.hooks.beforeRetry);
    Object.freeze(options.hooks.init);
    Object.freeze(options.https);
    Object.freeze(options.cacheOptions);
    Object.freeze(options.agent);
    Object.freeze(options.headers);
    Object.freeze(options.timeout);
    Object.freeze(options.retry);
    Object.freeze(options.retry.errorCodes);
    Object.freeze(options.retry.methods);
    Object.freeze(options.retry.statusCodes);
  }
};

// node_modules/got/dist/source/core/response.js
var isResponseOk = /* @__PURE__ */ __name((response) => {
  const { statusCode } = response;
  const { followRedirect } = response.request.options;
  const shouldFollow = typeof followRedirect === "function" ? followRedirect(response) : followRedirect;
  const limitStatusCode = shouldFollow ? 299 : 399;
  return statusCode >= 200 && statusCode <= limitStatusCode || statusCode === 304;
}, "isResponseOk");
var ParseError = class extends RequestError {
  static {
    __name(this, "ParseError");
  }
  name = "ParseError";
  code = "ERR_BODY_PARSE_FAILURE";
  constructor(error, response) {
    const { options } = response.request;
    super(`${error.message} in "${options.url.toString()}"`, error, response.request);
  }
};
var parseBody = /* @__PURE__ */ __name((response, responseType, parseJson, encoding) => {
  const { rawBody } = response;
  try {
    if (responseType === "text") {
      return rawBody.toString(encoding);
    }
    if (responseType === "json") {
      return rawBody.length === 0 ? "" : parseJson(rawBody.toString(encoding));
    }
    if (responseType === "buffer") {
      return rawBody;
    }
  } catch (error) {
    throw new ParseError(error, response);
  }
  throw new ParseError({
    message: `Unknown body type '${responseType}'`,
    name: "Error"
  }, response);
}, "parseBody");

// node_modules/got/dist/source/core/utils/is-client-request.js
function isClientRequest(clientRequest) {
  return clientRequest.writable && !clientRequest.writableEnded;
}
__name(isClientRequest, "isClientRequest");
var is_client_request_default = isClientRequest;

// node_modules/got/dist/source/core/utils/is-unix-socket-url.js
function isUnixSocketURL(url) {
  return url.protocol === "unix:" || url.hostname === "unix";
}
__name(isUnixSocketURL, "isUnixSocketURL");
function getUnixSocketPath(url) {
  if (!isUnixSocketURL(url)) {
    return void 0;
  }
  return /(?<socketPath>.+?):(?<path>.+)/.exec(`${url.pathname}${url.search}`)?.groups?.socketPath;
}
__name(getUnixSocketPath, "getUnixSocketPath");

// node_modules/got/dist/source/core/diagnostics-channel.js
var import_node_crypto2 = require("node:crypto");
var import_node_diagnostics_channel = __toESM(require("node:diagnostics_channel"), 1);
var channels = {
  requestCreate: import_node_diagnostics_channel.default.channel("got:request:create"),
  requestStart: import_node_diagnostics_channel.default.channel("got:request:start"),
  responseStart: import_node_diagnostics_channel.default.channel("got:response:start"),
  responseEnd: import_node_diagnostics_channel.default.channel("got:response:end"),
  retry: import_node_diagnostics_channel.default.channel("got:request:retry"),
  error: import_node_diagnostics_channel.default.channel("got:request:error"),
  redirect: import_node_diagnostics_channel.default.channel("got:response:redirect")
};
function generateRequestId() {
  return (0, import_node_crypto2.randomUUID)();
}
__name(generateRequestId, "generateRequestId");
function publishRequestCreate(message) {
  if (channels.requestCreate.hasSubscribers) {
    channels.requestCreate.publish(message);
  }
}
__name(publishRequestCreate, "publishRequestCreate");
function publishRequestStart(message) {
  if (channels.requestStart.hasSubscribers) {
    channels.requestStart.publish(message);
  }
}
__name(publishRequestStart, "publishRequestStart");
function publishResponseStart(message) {
  if (channels.responseStart.hasSubscribers) {
    channels.responseStart.publish(message);
  }
}
__name(publishResponseStart, "publishResponseStart");
function publishResponseEnd(message) {
  if (channels.responseEnd.hasSubscribers) {
    channels.responseEnd.publish(message);
  }
}
__name(publishResponseEnd, "publishResponseEnd");
function publishRetry(message) {
  if (channels.retry.hasSubscribers) {
    channels.retry.publish(message);
  }
}
__name(publishRetry, "publishRetry");
function publishError(message) {
  if (channels.error.hasSubscribers) {
    channels.error.publish(message);
  }
}
__name(publishError, "publishError");
function publishRedirect(message) {
  if (channels.redirect.hasSubscribers) {
    channels.redirect.publish(message);
  }
}
__name(publishRedirect, "publishRedirect");

// node_modules/got/dist/source/core/index.js
var supportsBrotli = distribution_default.string(import_node_process2.default.versions.brotli);
var supportsZstd2 = distribution_default.string(import_node_process2.default.versions.zstd);
var methodsWithoutBody = /* @__PURE__ */ new Set(["GET", "HEAD"]);
var cacheableStore = new WeakableMap();
var redirectCodes = /* @__PURE__ */ new Set([300, 301, 302, 303, 304, 307, 308]);
var errorsProcessedByHooks = /* @__PURE__ */ new WeakSet();
var proxiedRequestEvents = [
  "socket",
  "connect",
  "continue",
  "information",
  "upgrade"
];
var noop3 = /* @__PURE__ */ __name(() => {
}, "noop");
var Request = class _Request extends import_node_stream4.Duplex {
  static {
    __name(this, "Request");
  }
  // @ts-expect-error - Ignoring for now.
  ["constructor"];
  _noPipe;
  // @ts-expect-error https://github.com/microsoft/TypeScript/issues/9568
  options;
  response;
  requestUrl;
  redirectUrls = [];
  retryCount = 0;
  _stopReading = false;
  _stopRetry = noop3;
  _downloadedSize = 0;
  _uploadedSize = 0;
  _pipedServerResponses = /* @__PURE__ */ new Set();
  _request;
  _responseSize;
  _bodySize;
  _unproxyEvents = noop3;
  _isFromCache;
  _triggerRead = false;
  _jobs = [];
  _cancelTimeouts = noop3;
  _removeListeners = noop3;
  _nativeResponse;
  _flushed = false;
  _aborted = false;
  _expectedContentLength;
  _compressedBytesCount;
  _requestId = generateRequestId();
  // We need this because `this._request` if `undefined` when using cache
  _requestInitialized = false;
  constructor(url, options, defaults3) {
    super({
      // Don't destroy immediately, as the error may be emitted on unsuccessful retry
      autoDestroy: false,
      // It needs to be zero because we're just proxying the data to another stream
      highWaterMark: 0
    });
    this.on("pipe", (source) => {
      if (this.options.copyPipedHeaders && source?.headers) {
        Object.assign(this.options.headers, source.headers);
      }
    });
    this.on("newListener", (event) => {
      if (event === "retry" && this.listenerCount("retry") > 0) {
        throw new Error("A retry listener has been attached already.");
      }
    });
    try {
      this.options = new Options(url, options, defaults3);
      if (!this.options.url) {
        if (this.options.prefixUrl === "") {
          throw new TypeError("Missing `url` property");
        }
        this.options.url = "";
      }
      this.requestUrl = this.options.url;
      publishRequestCreate({
        requestId: this._requestId,
        url: this.options.url?.toString() ?? "",
        method: this.options.method
      });
    } catch (error) {
      const { options: options2 } = error;
      if (options2) {
        this.options = options2;
      }
      this.flush = async () => {
        this.flush = async () => {
        };
        import_node_process2.default.nextTick(() => {
          if (this.options) {
            this._beforeError(error);
          } else {
            const requestError = error instanceof RequestError ? error : new RequestError(error.message, error, this);
            this.destroy(requestError);
          }
        });
      };
      return;
    }
    const { body } = this.options;
    if (distribution_default.nodeStream(body)) {
      body.once("error", (error) => {
        if (this._flushed) {
          this._beforeError(new UploadError(error, this));
        } else {
          this.flush = async () => {
            this.flush = async () => {
            };
            this._beforeError(new UploadError(error, this));
          };
        }
      });
    }
    if (this.options.signal) {
      const abort = /* @__PURE__ */ __name(() => {
        if (this.options.signal?.reason?.name === "TimeoutError") {
          this.destroy(new TimeoutError(this.options.signal.reason, this.timings, this));
        } else {
          this.destroy(new AbortError(this));
        }
      }, "abort");
      if (this.options.signal.aborted) {
        abort();
      } else {
        this.options.signal.addEventListener("abort", abort);
        this._removeListeners = () => {
          this.options.signal?.removeEventListener("abort", abort);
        };
      }
    }
  }
  async flush() {
    if (this._flushed) {
      return;
    }
    this._flushed = true;
    try {
      await this._finalizeBody();
      if (this.destroyed) {
        return;
      }
      await this._makeRequest();
      if (this.destroyed) {
        this._request?.destroy();
        return;
      }
      for (const job of this._jobs) {
        job();
      }
      this._jobs.length = 0;
      this._requestInitialized = true;
    } catch (error) {
      this._beforeError(error);
    }
  }
  _beforeError(error) {
    if (this._stopReading) {
      return;
    }
    const { response, options } = this;
    const attemptCount = this.retryCount + (error.name === "RetryError" ? 0 : 1);
    this._stopReading = true;
    if (!(error instanceof RequestError)) {
      error = new RequestError(error.message, error, this);
    }
    const typedError = error;
    void (async () => {
      if (response?.readable && !response.rawBody && !this._request?.socket?.destroyed) {
        response.setEncoding(this.readableEncoding);
        const success = await this._setRawBody(response);
        if (success) {
          response.body = response.rawBody.toString();
        }
      }
      if (this.listenerCount("retry") !== 0) {
        let backoff;
        try {
          let retryAfter;
          if (response && "retry-after" in response.headers) {
            retryAfter = Number(response.headers["retry-after"]);
            if (Number.isNaN(retryAfter)) {
              retryAfter = Date.parse(response.headers["retry-after"]) - Date.now();
              if (retryAfter <= 0) {
                retryAfter = 1;
              }
            } else {
              retryAfter *= 1e3;
            }
          }
          const retryOptions = options.retry;
          const computedValue = calculate_retry_delay_default({
            attemptCount,
            retryOptions,
            error: typedError,
            retryAfter,
            computedValue: retryOptions.maxRetryAfter ?? options.timeout.request ?? Number.POSITIVE_INFINITY
          });
          if (retryOptions.enforceRetryRules && computedValue === 0) {
            backoff = 0;
          } else {
            backoff = await retryOptions.calculateDelay({
              attemptCount,
              retryOptions,
              error: typedError,
              retryAfter,
              computedValue
            });
          }
        } catch (error_) {
          void this._error(new RequestError(error_.message, error_, this));
          return;
        }
        if (backoff) {
          await new Promise((resolve) => {
            const timeout = setTimeout(resolve, backoff);
            this._stopRetry = () => {
              clearTimeout(timeout);
              resolve();
            };
          });
          if (this.destroyed) {
            return;
          }
          const bodyBeforeHooks = this.options.body;
          try {
            for (const hook of this.options.hooks.beforeRetry) {
              await hook(typedError, this.retryCount + 1);
            }
          } catch (error_) {
            void this._error(new RequestError(error_.message, error_, this));
            return;
          }
          if (this.destroyed) {
            return;
          }
          const bodyAfterHooks = this.options.body;
          const bodyWasReassigned = bodyBeforeHooks !== bodyAfterHooks;
          if (bodyWasReassigned) {
            const oldBody = bodyBeforeHooks;
            this.options.body = void 0;
            this.destroy();
            if (distribution_default.nodeStream(oldBody) && oldBody !== bodyAfterHooks) {
              oldBody.destroy();
            }
            if (distribution_default.nodeStream(bodyAfterHooks) && (bodyAfterHooks.readableEnded || bodyAfterHooks.destroyed)) {
              throw new TypeError("The reassigned stream body must be readable. Ensure you provide a fresh, readable stream in the beforeRetry hook.");
            }
            this.options._internals.body = bodyAfterHooks;
          } else {
            this.destroy();
          }
          publishRetry({
            requestId: this._requestId,
            retryCount: this.retryCount + 1,
            error: typedError,
            delay: backoff
          });
          this.emit("retry", this.retryCount + 1, error, (updatedOptions) => {
            const request = new _Request(options.url, updatedOptions, options);
            request.retryCount = this.retryCount + 1;
            import_node_process2.default.nextTick(() => {
              void request.flush();
            });
            return request;
          });
          return;
        }
      }
      void this._error(typedError);
    })();
  }
  _read() {
    this._triggerRead = true;
    const { response } = this;
    if (response && !this._stopReading) {
      if (response.readableLength) {
        this._triggerRead = false;
      }
      let data;
      while ((data = response.read()) !== null) {
        this._downloadedSize += data.length;
        const progress = this.downloadProgress;
        if (progress.percent < 1) {
          this.emit("downloadProgress", progress);
        }
        this.push(data);
      }
    }
  }
  _write(chunk2, encoding, callback) {
    const write = /* @__PURE__ */ __name(() => {
      this._writeRequest(chunk2, encoding, callback);
    }, "write");
    if (this._requestInitialized) {
      write();
    } else {
      this._jobs.push(write);
    }
  }
  _final(callback) {
    const endRequest = /* @__PURE__ */ __name(() => {
      if (!this._request || this._request.destroyed) {
        callback();
        return;
      }
      this._request.end((error) => {
        if (this._request?._writableState?.errored) {
          return;
        }
        if (!error) {
          this._bodySize = this._uploadedSize;
          this.emit("uploadProgress", this.uploadProgress);
          this._request?.emit("upload-complete");
        }
        callback(error);
      });
    }, "endRequest");
    if (this._requestInitialized) {
      endRequest();
    } else {
      this._jobs.push(endRequest);
    }
  }
  _destroy(error, callback) {
    this._stopReading = true;
    this.flush = async () => {
    };
    this._stopRetry();
    this._cancelTimeouts();
    this._removeListeners();
    if (this.options) {
      const { body } = this.options;
      if (distribution_default.nodeStream(body)) {
        body.destroy();
      }
    }
    if (this._request) {
      this._request.destroy();
    }
    const timings = this._request?.timings;
    if (timings && distribution_default.undefined(timings.end) && !distribution_default.undefined(timings.response) && distribution_default.undefined(timings.error) && distribution_default.undefined(timings.abort)) {
      timings.end = Date.now();
      if (distribution_default.undefined(timings.phases.total)) {
        timings.phases.download = timings.end - timings.response;
        timings.phases.total = timings.end - timings.start;
      }
    }
    if (error !== null && !distribution_default.undefined(error)) {
      const processedByHooks = error instanceof Error && errorsProcessedByHooks.has(error);
      if (!processedByHooks && !(error instanceof RequestError)) {
        error = error instanceof Error ? new RequestError(error.message, error, this) : new RequestError(String(error), {}, this);
      }
    }
    callback(error);
  }
  pipe(destination, options) {
    if (destination instanceof import_node_http2.ServerResponse) {
      this._pipedServerResponses.add(destination);
    }
    return super.pipe(destination, options);
  }
  unpipe(destination) {
    if (destination instanceof import_node_http2.ServerResponse) {
      this._pipedServerResponses.delete(destination);
    }
    super.unpipe(destination);
    return this;
  }
  _checkContentLengthMismatch() {
    if (this.options.strictContentLength && this._expectedContentLength !== void 0) {
      const actualSize = this._compressedBytesCount ?? this._downloadedSize;
      if (actualSize !== this._expectedContentLength) {
        this._beforeError(new ReadError({
          message: `Content-Length mismatch: expected ${this._expectedContentLength} bytes, received ${actualSize} bytes`,
          name: "Error",
          code: "ERR_HTTP_CONTENT_LENGTH_MISMATCH"
        }, this));
        return true;
      }
    }
    return false;
  }
  async _finalizeBody() {
    const { options } = this;
    const { headers } = options;
    const isForm = !distribution_default.undefined(options.form);
    const isJSON = !distribution_default.undefined(options.json);
    const isBody = !distribution_default.undefined(options.body);
    const cannotHaveBody = methodsWithoutBody.has(options.method) && !(options.method === "GET" && options.allowGetBody);
    if (isForm || isJSON || isBody) {
      if (cannotHaveBody) {
        throw new TypeError(`The \`${options.method}\` method cannot be used with a body`);
      }
      const noContentType = !distribution_default.string(headers["content-type"]);
      if (isBody) {
        if (isFormData2(options.body)) {
          const encoder = new FormDataEncoder(options.body);
          if (noContentType) {
            headers["content-type"] = encoder.headers["Content-Type"];
          }
          if ("Content-Length" in encoder.headers) {
            headers["content-length"] = encoder.headers["Content-Length"];
          }
          options.body = encoder.encode();
        }
        if (isFormData3(options.body) && noContentType) {
          headers["content-type"] = `multipart/form-data; boundary=${options.body.getBoundary()}`;
        }
      } else if (isForm) {
        if (noContentType) {
          headers["content-type"] = "application/x-www-form-urlencoded";
        }
        const { form } = options;
        options.form = void 0;
        options.body = new URLSearchParams(form).toString();
      } else {
        if (noContentType) {
          headers["content-type"] = "application/json";
        }
        const { json } = options;
        options.json = void 0;
        options.body = options.stringifyJson(json);
      }
      const uploadBodySize = await getBodySize(options.body, options.headers);
      if (distribution_default.undefined(headers["content-length"]) && distribution_default.undefined(headers["transfer-encoding"]) && !cannotHaveBody && !distribution_default.undefined(uploadBodySize)) {
        headers["content-length"] = String(uploadBodySize);
      }
    }
    if (options.responseType === "json" && !("accept" in options.headers)) {
      options.headers.accept = "application/json";
    }
    this._bodySize = Number(headers["content-length"]) || void 0;
  }
  async _onResponseBase(response) {
    if (this.isAborted) {
      return;
    }
    const { options } = this;
    const { url } = options;
    this._nativeResponse = response;
    const statusCode = response.statusCode;
    const { method } = options;
    const hasNoBody = method === "HEAD" || statusCode >= 100 && statusCode < 200 || statusCode === 204 || statusCode === 205 || statusCode === 304;
    if (options.decompress && !hasNoBody) {
      if (options.strictContentLength) {
        this._compressedBytesCount = 0;
        this._nativeResponse.on("data", (chunk2) => {
          this._compressedBytesCount += byteLength(chunk2);
        });
      }
      response = decompressResponse(response);
    }
    const typedResponse = response;
    typedResponse.statusMessage = typedResponse.statusMessage || import_node_http2.default.STATUS_CODES[statusCode];
    typedResponse.url = options.url.toString();
    typedResponse.requestUrl = this.requestUrl;
    typedResponse.redirectUrls = this.redirectUrls;
    typedResponse.request = this;
    typedResponse.isFromCache = this._nativeResponse.fromCache ?? false;
    typedResponse.ip = this.ip;
    typedResponse.retryCount = this.retryCount;
    typedResponse.ok = isResponseOk(typedResponse);
    this._isFromCache = typedResponse.isFromCache;
    this._responseSize = Number(response.headers["content-length"]) || void 0;
    this.response = typedResponse;
    publishResponseStart({
      requestId: this._requestId,
      url: typedResponse.url,
      statusCode,
      headers: response.headers,
      isFromCache: typedResponse.isFromCache
    });
    response.once("error", (error) => {
      this._aborted = true;
      response.destroy();
      this._beforeError(new ReadError(error, this));
    });
    response.once("aborted", () => {
      this._aborted = true;
      if (!this._checkContentLengthMismatch()) {
        this._beforeError(new ReadError({
          name: "Error",
          message: "The server aborted pending request",
          code: "ECONNRESET"
        }, this));
      }
    });
    const rawCookies = response.headers["set-cookie"];
    if (distribution_default.object(options.cookieJar) && rawCookies) {
      let promises = rawCookies.map(async (rawCookie) => options.cookieJar.setCookie(rawCookie, url.toString()));
      if (options.ignoreInvalidCookies) {
        promises = promises.map(async (promise) => {
          try {
            await promise;
          } catch {
          }
        });
      }
      try {
        await Promise.all(promises);
      } catch (error) {
        this._beforeError(error);
        return;
      }
    }
    if (this.isAborted) {
      return;
    }
    if (response.headers.location && redirectCodes.has(statusCode)) {
      const shouldFollow = typeof options.followRedirect === "function" ? options.followRedirect(typedResponse) : options.followRedirect;
      if (shouldFollow) {
        response.resume();
        this._cancelTimeouts();
        this._unproxyEvents();
        if (this.redirectUrls.length >= options.maxRedirects) {
          this._beforeError(new MaxRedirectsError(this));
          return;
        }
        this._request = void 0;
        this._downloadedSize = 0;
        const updatedOptions = new Options(void 0, void 0, this.options);
        const serverRequestedGet = statusCode === 303 && updatedOptions.method !== "GET" && updatedOptions.method !== "HEAD";
        const canRewrite = statusCode !== 307 && statusCode !== 308;
        const userRequestedGet = updatedOptions.methodRewriting && canRewrite;
        if (serverRequestedGet || userRequestedGet) {
          updatedOptions.method = "GET";
          updatedOptions.body = void 0;
          updatedOptions.json = void 0;
          updatedOptions.form = void 0;
          delete updatedOptions.headers["content-length"];
        }
        try {
          const redirectBuffer = import_node_buffer.Buffer.from(response.headers.location, "binary").toString();
          const redirectUrl = new URL(redirectBuffer, url);
          if (!isUnixSocketURL(url) && isUnixSocketURL(redirectUrl)) {
            this._beforeError(new RequestError("Cannot redirect to UNIX socket", {}, this));
            return;
          }
          const isDifferentOrigin = redirectUrl.hostname !== url.hostname || redirectUrl.port !== url.port || getUnixSocketPath(url) !== getUnixSocketPath(redirectUrl);
          if (isDifferentOrigin) {
            if ("host" in updatedOptions.headers) {
              delete updatedOptions.headers.host;
            }
            if ("cookie" in updatedOptions.headers) {
              delete updatedOptions.headers.cookie;
            }
            if ("authorization" in updatedOptions.headers) {
              delete updatedOptions.headers.authorization;
            }
            if (updatedOptions.username || updatedOptions.password) {
              updatedOptions.username = "";
              updatedOptions.password = "";
            }
          } else {
            redirectUrl.username = updatedOptions.username;
            redirectUrl.password = updatedOptions.password;
          }
          this.redirectUrls.push(redirectUrl);
          updatedOptions.url = redirectUrl;
          for (const hook of updatedOptions.hooks.beforeRedirect) {
            await hook(updatedOptions, typedResponse);
          }
          publishRedirect({
            requestId: this._requestId,
            fromUrl: url.toString(),
            toUrl: redirectUrl.toString(),
            statusCode
          });
          this.emit("redirect", updatedOptions, typedResponse);
          this.options = updatedOptions;
          await this._makeRequest();
        } catch (error) {
          this._beforeError(error);
          return;
        }
        return;
      }
    }
    if (options.isStream && options.throwHttpErrors && !isResponseOk(typedResponse)) {
      this._beforeError(new HTTPError(typedResponse));
      return;
    }
    const wasDecompressed = response !== this._nativeResponse;
    if (!hasNoBody && (!wasDecompressed || options.strictContentLength)) {
      const contentLengthHeader = this._nativeResponse.headers["content-length"];
      if (contentLengthHeader !== void 0) {
        const expectedLength = Number(contentLengthHeader);
        if (!Number.isNaN(expectedLength) && expectedLength >= 0) {
          this._expectedContentLength = expectedLength;
        }
      }
    }
    response.once("end", () => {
      if (this._checkContentLengthMismatch()) {
        return;
      }
      this._responseSize = this._downloadedSize;
      this.emit("downloadProgress", this.downloadProgress);
      publishResponseEnd({
        requestId: this._requestId,
        url: typedResponse.url,
        statusCode,
        bodySize: this._downloadedSize,
        timings: this.timings
      });
      this.push(null);
    });
    this.emit("downloadProgress", this.downloadProgress);
    response.on("readable", () => {
      if (this._triggerRead) {
        this._read();
      }
    });
    this.on("resume", () => {
      response.resume();
    });
    this.on("pause", () => {
      response.pause();
    });
    if (this._noPipe) {
      const success = await this._setRawBody();
      if (success) {
        this.emit("response", response);
      }
      return;
    }
    this.emit("response", response);
    for (const destination of this._pipedServerResponses) {
      if (destination.headersSent) {
        continue;
      }
      const wasDecompressed2 = response !== this._nativeResponse;
      for (const key in response.headers) {
        if (Object.hasOwn(response.headers, key)) {
          const value = response.headers[key];
          if (wasDecompressed2 && (key === "content-encoding" || key === "content-length")) {
            continue;
          }
          if (value !== void 0) {
            destination.setHeader(key, value);
          }
        }
      }
      destination.statusCode = statusCode;
    }
  }
  async _setRawBody(from = this) {
    if (from.readableEnded) {
      return false;
    }
    try {
      const fromArray = await from.toArray();
      const rawBody = isBuffer(fromArray.at(0)) ? import_node_buffer.Buffer.concat(fromArray) : import_node_buffer.Buffer.from(fromArray.join(""));
      if (!this.isAborted) {
        this.response.rawBody = rawBody;
        return true;
      }
    } catch {
    }
    return false;
  }
  async _onResponse(response) {
    try {
      await this._onResponseBase(response);
    } catch (error) {
      this._beforeError(error);
    }
  }
  _onRequest(request) {
    const { options } = this;
    const { timeout, url } = options;
    publishRequestStart({
      requestId: this._requestId,
      url: url?.toString() ?? "",
      method: options.method,
      headers: options.headers
    });
    timer_default(request);
    this._cancelTimeouts = timedOut(request, timeout, url);
    if (this.options.http2) {
      request.removeAllListeners("timeout");
      request.once("socket", (socket) => {
        socket.removeAllListeners("timeout");
      });
    }
    const responseEventName = options.cache ? "cacheableResponse" : "response";
    request.once(responseEventName, (response) => {
      void this._onResponse(response);
    });
    request.once("error", (error) => {
      this._aborted = true;
      request.destroy();
      error = error instanceof TimeoutError2 ? new TimeoutError(error, this.timings, this) : new RequestError(error.message, error, this);
      this._beforeError(error);
    });
    this._unproxyEvents = proxyEvents(request, this, proxiedRequestEvents);
    this._request = request;
    this.emit("uploadProgress", this.uploadProgress);
    this._sendBody();
    this.emit("request", request);
  }
  async _asyncWrite(chunk2) {
    return new Promise((resolve, reject) => {
      super.write(chunk2, (error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  }
  _sendBody() {
    const { body } = this.options;
    const currentRequest = this.redirectUrls.length === 0 ? this : this._request ?? this;
    if (distribution_default.nodeStream(body)) {
      body.pipe(currentRequest);
    } else if (distribution_default.buffer(body)) {
      this._writeRequest(body, void 0, () => {
      });
      currentRequest.end();
    } else if (distribution_default.typedArray(body)) {
      const typedArray = body;
      const uint8View = new Uint8Array(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
      this._writeRequest(uint8View, void 0, () => {
      });
      currentRequest.end();
    } else if (distribution_default.asyncIterable(body) || distribution_default.iterable(body) && !distribution_default.string(body) && !isBuffer(body)) {
      (async () => {
        try {
          for await (const chunk2 of body) {
            await this._asyncWrite(chunk2);
          }
          super.end();
        } catch (error) {
          this._beforeError(error);
        }
      })();
    } else if (distribution_default.undefined(body)) {
      const cannotHaveBody = methodsWithoutBody.has(this.options.method) && !(this.options.method === "GET" && this.options.allowGetBody);
      if ((this._noPipe ?? false) || cannotHaveBody || currentRequest !== this) {
        currentRequest.end();
      }
    } else {
      this._writeRequest(body, void 0, () => {
      });
      currentRequest.end();
    }
  }
  _prepareCache(cache) {
    if (cacheableStore.has(cache)) {
      return;
    }
    const cacheableRequest = new dist_default(((requestOptions, handler) => {
      const wrappedHandler = handler ? (response) => {
        const { beforeCacheHooks, gotRequest } = requestOptions;
        if (!beforeCacheHooks || beforeCacheHooks.length === 0) {
          handler(response);
          return;
        }
        try {
          for (const hook of beforeCacheHooks) {
            const result2 = hook(response);
            if (result2 === false) {
              response.headers["cache-control"] = "no-cache, no-store, must-revalidate";
              response.headers.pragma = "no-cache";
              response.headers.expires = "0";
              handler(response);
              return;
            }
            if (distribution_default.promise(result2)) {
              throw new TypeError("beforeCache hooks must be synchronous. The hook returned a Promise, but this hook must return synchronously. If you need async logic, use beforeRequest hook instead.");
            }
            if (result2 !== void 0) {
              throw new TypeError("beforeCache hook must return false or undefined. To modify the response, mutate it directly.");
            }
          }
        } catch (error) {
          if (gotRequest) {
            gotRequest._beforeError(error instanceof RequestError ? error : new RequestError(error.message, error, gotRequest));
            return;
          }
          console.error("Got: beforeCache hook error (request context unavailable):", error);
          handler(response);
          return;
        }
        handler(response);
      } : handler;
      const result = requestOptions._request(requestOptions, wrappedHandler);
      if (distribution_default.promise(result)) {
        result.once = (event, handler2) => {
          if (event === "error") {
            (async () => {
              try {
                await result;
              } catch (error) {
                handler2(error);
              }
            })();
          } else if (event === "abort" || event === "destroy") {
            (async () => {
              try {
                const request = await result;
                request.once(event, handler2);
              } catch {
              }
            })();
          } else {
            throw new Error(`Unknown HTTP2 promise event: ${event}`);
          }
          return result;
        };
      }
      return result;
    }), cache);
    cacheableStore.set(cache, cacheableRequest.request());
  }
  async _createCacheableRequest(url, options) {
    return new Promise((resolve, reject) => {
      Object.assign(options, urlToOptions(url));
      let request;
      const cacheRequest = cacheableStore.get(options.cache)(options, async (response) => {
        response._readableState.autoDestroy = false;
        if (request) {
          const fix = /* @__PURE__ */ __name(() => {
            if (response.req) {
              response.complete = response.req.res.complete;
            } else if (response.complete === void 0) {
              response.complete = true;
            }
          }, "fix");
          response.prependOnceListener("end", fix);
          fix();
          (await request).emit("cacheableResponse", response);
        }
        resolve(response);
      });
      cacheRequest.once("error", reject);
      cacheRequest.once("request", async (requestOrPromise) => {
        request = requestOrPromise;
        resolve(request);
      });
    });
  }
  async _makeRequest() {
    const { options } = this;
    const { headers, username, password } = options;
    const cookieJar = options.cookieJar;
    for (const key in headers) {
      if (distribution_default.undefined(headers[key])) {
        delete headers[key];
      } else if (distribution_default.null(headers[key])) {
        throw new TypeError(`Use \`undefined\` instead of \`null\` to delete the \`${key}\` header`);
      }
    }
    if (options.decompress && distribution_default.undefined(headers["accept-encoding"])) {
      const encodings = ["gzip", "deflate"];
      if (supportsBrotli) {
        encodings.push("br");
      }
      if (supportsZstd2) {
        encodings.push("zstd");
      }
      headers["accept-encoding"] = encodings.join(", ");
    }
    if (username || password) {
      const credentials = import_node_buffer.Buffer.from(`${username}:${password}`).toString("base64");
      headers.authorization = `Basic ${credentials}`;
    }
    if (cookieJar) {
      const cookieString = await cookieJar.getCookieString(options.url.toString());
      if (distribution_default.nonEmptyString(cookieString)) {
        headers.cookie = cookieString;
      }
    }
    let request;
    for (const hook of options.hooks.beforeRequest) {
      const result = await hook(options, { retryCount: this.retryCount });
      if (!distribution_default.undefined(result)) {
        request = /* @__PURE__ */ __name(() => result, "request");
        break;
      }
    }
    request ||= options.getRequestFunction();
    const url = options.url;
    this._requestOptions = options.createNativeRequestOptions();
    if (options.cache) {
      this._requestOptions._request = request;
      this._requestOptions.cache = options.cache;
      this._requestOptions.body = options.body;
      this._requestOptions.beforeCacheHooks = options.hooks.beforeCache;
      this._requestOptions.gotRequest = this;
      try {
        this._prepareCache(options.cache);
      } catch (error) {
        throw new CacheError(error, this);
      }
    }
    const function_ = options.cache ? this._createCacheableRequest : request;
    try {
      let requestOrResponse = function_(url, this._requestOptions);
      if (distribution_default.promise(requestOrResponse)) {
        requestOrResponse = await requestOrResponse;
      }
      if (distribution_default.undefined(requestOrResponse)) {
        requestOrResponse = options.getFallbackRequestFunction()(url, this._requestOptions);
        if (distribution_default.promise(requestOrResponse)) {
          requestOrResponse = await requestOrResponse;
        }
      }
      if (is_client_request_default(requestOrResponse)) {
        this._onRequest(requestOrResponse);
      } else if (this.writableEnded) {
        void this._onResponse(requestOrResponse);
      } else {
        this.once("finish", () => {
          void this._onResponse(requestOrResponse);
        });
        this._sendBody();
      }
    } catch (error) {
      if (error instanceof CacheError2) {
        throw new CacheError(error, this);
      }
      throw error;
    }
  }
  async _error(error) {
    try {
      if (this.options && error instanceof HTTPError && !this.options.throwHttpErrors) {
      } else if (this.options) {
        const hooks2 = this.options.hooks.beforeError;
        if (hooks2.length > 0) {
          for (const hook of hooks2) {
            error = await hook(error);
            if (!(error instanceof Error)) {
              throw new TypeError(`The \`beforeError\` hook must return an Error instance. Received ${distribution_default.string(error) ? "string" : String(typeof error)}.`);
            }
          }
          if (!(error instanceof RequestError)) {
            errorsProcessedByHooks.add(error);
          }
        }
      }
    } catch (error_) {
      error = new RequestError(error_.message, error_, this);
    }
    publishError({
      requestId: this._requestId,
      url: this.options?.url?.toString() ?? "",
      error,
      timings: this.timings
    });
    this.destroy(error);
    if (this._noPipe) {
      import_node_process2.default.nextTick(() => {
        this.emit("error", error);
      });
    }
  }
  _writeRequest(chunk2, encoding, callback) {
    if (!this._request || this._request.destroyed) {
      callback();
      return;
    }
    this._request.write(chunk2, encoding, (error) => {
      if (!error && !this._request.destroyed) {
        const bytes = typeof chunk2 === "string" ? import_node_buffer.Buffer.from(chunk2, encoding) : chunk2;
        this._uploadedSize += byteLength(bytes);
        const progress = this.uploadProgress;
        if (progress.percent < 1) {
          this.emit("uploadProgress", progress);
        }
      }
      callback(error);
    });
  }
  /**
  The remote IP address.
  */
  get ip() {
    return this.socket?.remoteAddress;
  }
  /**
  Indicates whether the request has been aborted or not.
  */
  get isAborted() {
    return this._aborted;
  }
  get socket() {
    return this._request?.socket ?? void 0;
  }
  /**
  Progress event for downloading (receiving a response).
  */
  get downloadProgress() {
    let percent;
    if (this._responseSize) {
      percent = this._downloadedSize / this._responseSize;
    } else if (this._responseSize === this._downloadedSize) {
      percent = 1;
    } else {
      percent = 0;
    }
    return {
      percent,
      transferred: this._downloadedSize,
      total: this._responseSize
    };
  }
  /**
  Progress event for uploading (sending a request).
  */
  get uploadProgress() {
    let percent;
    if (this._bodySize) {
      percent = this._uploadedSize / this._bodySize;
    } else if (this._bodySize === this._uploadedSize) {
      percent = 1;
    } else {
      percent = 0;
    }
    return {
      percent,
      transferred: this._uploadedSize,
      total: this._bodySize
    };
  }
  /**
      The object contains the following properties:
  
      - `start` - Time when the request started.
      - `socket` - Time when a socket was assigned to the request.
      - `lookup` - Time when the DNS lookup finished.
      - `connect` - Time when the socket successfully connected.
      - `secureConnect` - Time when the socket securely connected.
      - `upload` - Time when the request finished uploading.
      - `response` - Time when the request fired `response` event.
      - `end` - Time when the response fired `end` event.
      - `error` - Time when the request fired `error` event.
      - `abort` - Time when the request fired `abort` event.
      - `phases`
          - `wait` - `timings.socket - timings.start`
          - `dns` - `timings.lookup - timings.socket`
          - `tcp` - `timings.connect - timings.lookup`
          - `tls` - `timings.secureConnect - timings.connect`
          - `request` - `timings.upload - (timings.secureConnect || timings.connect)`
          - `firstByte` - `timings.response - timings.upload`
          - `download` - `timings.end - timings.response`
          - `total` - `(timings.end || timings.error || timings.abort) - timings.start`
  
      If something has not been measured yet, it will be `undefined`.
  
      __Note__: The time is a `number` representing the milliseconds elapsed since the UNIX epoch.
      */
  get timings() {
    return this._request?.timings;
  }
  /**
  Whether the response was retrieved from the cache.
  */
  get isFromCache() {
    return this._isFromCache;
  }
  get reusedSocket() {
    return this._request?.reusedSocket;
  }
  /**
  Whether the stream is read-only. Returns `true` when `body`, `json`, or `form` options are provided.
  */
  get isReadonly() {
    return !distribution_default.undefined(this.options?.body) || !distribution_default.undefined(this.options?.json) || !distribution_default.undefined(this.options?.form);
  }
};

// node_modules/got/dist/source/as-promise/types.js
var CancelError2 = class extends RequestError {
  static {
    __name(this, "CancelError");
  }
  constructor(request) {
    super("Promise was canceled", {}, request);
    this.name = "CancelError";
    this.code = "ERR_CANCELED";
  }
  /**
  Whether the promise is canceled.
  */
  get isCanceled() {
    return true;
  }
};

// node_modules/got/dist/source/as-promise/index.js
var proxiedRequestEvents2 = [
  "request",
  "response",
  "redirect",
  "uploadProgress",
  "downloadProgress"
];
function asPromise(firstRequest) {
  let globalRequest;
  let globalResponse;
  let normalizedOptions;
  const emitter = new import_node_events4.EventEmitter();
  let promiseSettled = false;
  const promise = new PCancelable((resolve, reject, onCancel) => {
    onCancel(() => {
      globalRequest.destroy();
    });
    onCancel.shouldReject = false;
    onCancel(() => {
      promiseSettled = true;
      reject(new CancelError2(globalRequest));
    });
    const makeRequest = /* @__PURE__ */ __name((retryCount) => {
      onCancel(() => {
      });
      const request = firstRequest ?? new Request(void 0, void 0, normalizedOptions);
      request.retryCount = retryCount;
      request._noPipe = true;
      globalRequest = request;
      request.once("response", async (response) => {
        const contentEncoding = (response.headers["content-encoding"] ?? "").toLowerCase();
        const isCompressed = contentEncoding === "gzip" || contentEncoding === "deflate" || contentEncoding === "br" || contentEncoding === "zstd";
        const { options } = request;
        if (isCompressed && !options.decompress) {
          response.body = response.rawBody;
        } else {
          try {
            response.body = parseBody(response, options.responseType, options.parseJson, options.encoding);
          } catch (error) {
            try {
              response.body = response.rawBody.toString();
            } catch (error2) {
              request._beforeError(new ParseError(error2, response));
              return;
            }
            if (isResponseOk(response)) {
              request._beforeError(error);
              return;
            }
          }
        }
        try {
          const hooks2 = options.hooks.afterResponse;
          for (const [index, hook] of hooks2.entries()) {
            response = await hook(response, async (updatedOptions) => {
              const preserveHooks = updatedOptions.preserveHooks ?? false;
              options.merge(updatedOptions);
              options.prefixUrl = "";
              if (updatedOptions.url) {
                options.url = updatedOptions.url;
              }
              if (!preserveHooks) {
                options.hooks.afterResponse = options.hooks.afterResponse.slice(0, index);
              }
              throw new RetryError(request);
            });
            if (!(distribution_default.object(response) && distribution_default.number(response.statusCode) && "body" in response)) {
              throw new TypeError("The `afterResponse` hook returned an invalid value");
            }
          }
        } catch (error) {
          request._beforeError(error);
          return;
        }
        globalResponse = response;
        if (!isResponseOk(response)) {
          request._beforeError(new HTTPError(response));
          return;
        }
        request.destroy();
        promiseSettled = true;
        resolve(request.options.resolveBodyOnly ? response.body : response);
      });
      let handledFinalError = false;
      const onError = /* @__PURE__ */ __name((error) => {
        if (promise.isCanceled) {
          return;
        }
        if (!request._stopReading) {
          request._beforeError(error);
          return;
        }
        if (handledFinalError) {
          return;
        }
        handledFinalError = true;
        promiseSettled = true;
        const { options } = request;
        if (error instanceof HTTPError && !options.throwHttpErrors) {
          const { response } = error;
          request.destroy();
          resolve(request.options.resolveBodyOnly ? response.body : response);
          return;
        }
        reject(error);
      }, "onError");
      request.on("error", onError);
      const previousBody = request.options?.body;
      request.once("retry", (newRetryCount, error) => {
        firstRequest = void 0;
        if (promiseSettled) {
          return;
        }
        const newBody = request.options.body;
        if (previousBody === newBody && distribution_default.nodeStream(newBody)) {
          error.message = "Cannot retry with consumed body stream";
          onError(error);
          return;
        }
        normalizedOptions = request.options;
        makeRequest(newRetryCount);
      });
      proxyEvents(request, emitter, proxiedRequestEvents2);
      if (distribution_default.undefined(firstRequest)) {
        void request.flush();
      }
    }, "makeRequest");
    makeRequest(0);
  });
  promise.on = (event, function_) => {
    emitter.on(event, function_);
    return promise;
  };
  promise.off = (event, function_) => {
    emitter.off(event, function_);
    return promise;
  };
  const shortcut = /* @__PURE__ */ __name((promiseToAwait, responseType) => {
    const newPromise = (async () => {
      await promiseToAwait;
      const { options } = globalResponse.request;
      return parseBody(globalResponse, responseType, options.parseJson, options.encoding);
    })();
    Object.defineProperties(newPromise, Object.getOwnPropertyDescriptors(promiseToAwait));
    return newPromise;
  }, "shortcut");
  promise.json = function() {
    if (globalRequest.options) {
      const { headers } = globalRequest.options;
      if (!globalRequest.writableFinished && !("accept" in headers)) {
        headers.accept = "application/json";
      }
    }
    return shortcut(this, "json");
  };
  promise.buffer = function() {
    return shortcut(this, "buffer");
  };
  promise.text = function() {
    return shortcut(this, "text");
  };
  return promise;
}
__name(asPromise, "asPromise");

// node_modules/got/dist/source/create.js
var isGotInstance = /* @__PURE__ */ __name((value) => distribution_default.function(value), "isGotInstance");
var aliases = [
  "get",
  "post",
  "put",
  "patch",
  "head",
  "delete"
];
var create = /* @__PURE__ */ __name((defaults3) => {
  defaults3 = {
    options: new Options(void 0, void 0, defaults3.options),
    handlers: [...defaults3.handlers],
    mutableDefaults: defaults3.mutableDefaults
  };
  Object.defineProperty(defaults3, "mutableDefaults", {
    enumerable: true,
    configurable: false,
    writable: false
  });
  const got2 = /* @__PURE__ */ __name(((url, options, defaultOptions2 = defaults3.options) => {
    const request = new Request(url, options, defaultOptions2);
    let promise;
    const lastHandler = /* @__PURE__ */ __name((normalized) => {
      request.options = normalized;
      request._noPipe = !normalized?.isStream;
      void request.flush();
      if (normalized?.isStream) {
        return request;
      }
      promise ||= asPromise(request);
      return promise;
    }, "lastHandler");
    let iteration = 0;
    const iterateHandlers = /* @__PURE__ */ __name((newOptions) => {
      const handler = defaults3.handlers[iteration++] ?? lastHandler;
      const result = handler(newOptions, iterateHandlers);
      if (distribution_default.promise(result) && !request.options?.isStream) {
        promise ||= asPromise(request);
        if (result !== promise) {
          const descriptors = Object.getOwnPropertyDescriptors(promise);
          for (const key in descriptors) {
            if (key in result) {
              delete descriptors[key];
            }
          }
          Object.defineProperties(result, descriptors);
          result.cancel = promise.cancel;
        }
      }
      return result;
    }, "iterateHandlers");
    return iterateHandlers(request.options);
  }), "got");
  got2.extend = (...instancesOrOptions) => {
    const options = new Options(void 0, void 0, defaults3.options);
    const handlers2 = [...defaults3.handlers];
    let mutableDefaults;
    for (const value of instancesOrOptions) {
      if (isGotInstance(value)) {
        options.merge(value.defaults.options);
        handlers2.push(...value.defaults.handlers);
        mutableDefaults = value.defaults.mutableDefaults;
      } else {
        options.merge(value);
        if (value.handlers) {
          handlers2.push(...value.handlers);
        }
        mutableDefaults = value.mutableDefaults;
      }
    }
    return create({
      options,
      handlers: handlers2,
      mutableDefaults: Boolean(mutableDefaults)
    });
  };
  const paginateEach = /* @__PURE__ */ __name((async function* (url, options) {
    let normalizedOptions = new Options(url, options, defaults3.options);
    normalizedOptions.resolveBodyOnly = false;
    const { pagination } = normalizedOptions;
    assert.function(pagination.transform);
    assert.function(pagination.shouldContinue);
    assert.function(pagination.filter);
    assert.function(pagination.paginate);
    assert.number(pagination.countLimit);
    assert.number(pagination.requestLimit);
    assert.number(pagination.backoff);
    const allItems = [];
    let { countLimit } = pagination;
    let numberOfRequests = 0;
    while (numberOfRequests < pagination.requestLimit) {
      if (numberOfRequests !== 0) {
        await (0, import_promises2.setTimeout)(pagination.backoff);
      }
      const response = await got2(void 0, void 0, normalizedOptions);
      const parsed = await pagination.transform(response);
      const currentItems = [];
      assert.array(parsed);
      for (const item of parsed) {
        if (pagination.filter({ item, currentItems, allItems })) {
          if (!pagination.shouldContinue({ item, currentItems, allItems })) {
            return;
          }
          yield item;
          if (pagination.stackAllItems) {
            allItems.push(item);
          }
          currentItems.push(item);
          if (--countLimit <= 0) {
            return;
          }
        }
      }
      const optionsToMerge = pagination.paginate({
        response,
        currentItems,
        allItems
      });
      if (optionsToMerge === false) {
        return;
      }
      if (optionsToMerge === response.request.options) {
        normalizedOptions = response.request.options;
      } else {
        normalizedOptions.merge(optionsToMerge);
        try {
          assert.any([distribution_default.urlInstance, distribution_default.undefined], optionsToMerge.url);
        } catch (error) {
          if (error instanceof Error) {
            error.message = `Option 'pagination.paginate.url': ${error.message}`;
          }
          throw error;
        }
        if (optionsToMerge.url !== void 0) {
          normalizedOptions.prefixUrl = "";
          normalizedOptions.url = optionsToMerge.url;
        }
      }
      numberOfRequests++;
    }
  }), "paginateEach");
  got2.paginate = paginateEach;
  got2.paginate.all = (async (url, options) => {
    const results = [];
    for await (const item of paginateEach(url, options)) {
      results.push(item);
    }
    return results;
  });
  got2.paginate.each = paginateEach;
  got2.stream = ((url, options) => got2(url, { ...options, isStream: true }));
  for (const method of aliases) {
    got2[method] = ((url, options) => got2(url, { ...options, method }));
    got2.stream[method] = ((url, options) => got2(url, { ...options, method, isStream: true }));
  }
  if (!defaults3.mutableDefaults) {
    Object.freeze(defaults3.handlers);
    defaults3.options.freeze();
  }
  Object.defineProperty(got2, "defaults", {
    value: defaults3,
    writable: false,
    configurable: false,
    enumerable: true
  });
  return got2;
}, "create");
var create_default = create;

// node_modules/got/dist/source/index.js
var defaults = {
  options: new Options(),
  handlers: [],
  mutableDefaults: false
};
var got = create_default(defaults);

// node_modules/header-generator/index.mjs
var import_index = __toESM(require_header_generator2(), 1);
var HeaderGenerator = import_index.default.HeaderGenerator;
var PRESETS = import_index.default.PRESETS;
var headerGeneratorOptionsShape = import_index.default.headerGeneratorOptionsShape;

// src/agent/transform-headers-agent.ts
var import_node_http3 = require("node:http");

// src/agent/wrapped-agent.ts
var WrappedAgent = class {
  static {
    __name(this, "WrappedAgent");
  }
  agent;
  constructor(agent) {
    this.agent = agent;
  }
  addRequest(request, options) {
    this.agent.addRequest(request, options);
  }
  get keepAlive() {
    return this.agent.keepAlive;
  }
  get maxSockets() {
    return this.agent.maxSockets;
  }
  get options() {
    return this.agent.options;
  }
  get defaultPort() {
    return this.agent.defaultPort;
  }
  get protocol() {
    return this.agent.protocol;
  }
  destroy() {
    this.agent.destroy();
  }
  // Let's implement `HttpAgent` so we don't have to
  // type `WrappedAgent as unknown as HttpAgent`
  get maxFreeSockets() {
    return this.agent.maxFreeSockets;
  }
  get maxTotalSockets() {
    return this.agent.maxTotalSockets;
  }
  get freeSockets() {
    return this.agent.freeSockets;
  }
  get sockets() {
    return this.agent.sockets;
  }
  get requests() {
    return this.agent.requests;
  }
  on(eventName, listener) {
    this.agent.on(eventName, listener);
    return this;
  }
  once(eventName, listener) {
    this.agent.once(eventName, listener);
    return this;
  }
  off(eventName, listener) {
    this.agent.off(eventName, listener);
    return this;
  }
  addListener(eventName, listener) {
    this.agent.addListener(eventName, listener);
    return this;
  }
  removeListener(eventName, listener) {
    this.agent.removeListener(eventName, listener);
    return this;
  }
  removeAllListeners(eventName) {
    this.agent.removeAllListeners(eventName);
    return this;
  }
  setMaxListeners(n2) {
    this.agent.setMaxListeners(n2);
    return this;
  }
  getMaxListeners() {
    return this.agent.getMaxListeners();
  }
  listeners(eventName) {
    return this.agent.listeners(eventName);
  }
  rawListeners(eventName) {
    return this.agent.rawListeners(eventName);
  }
  emit(eventName, ...args) {
    return this.agent.emit(eventName, ...args);
  }
  eventNames() {
    return this.agent.eventNames();
  }
  listenerCount(eventName) {
    return this.agent.listenerCount(eventName);
  }
  prependListener(eventName, listener) {
    this.agent.prependListener(eventName, listener);
    return this;
  }
  prependOnceListener(eventName, listener) {
    this.agent.prependOnceListener(eventName, listener);
    return this;
  }
  createConnection(options, callback) {
    return this.agent.createConnection(options, callback);
  }
  keepSocketAlive(socket) {
    this.agent.keepSocketAlive(socket);
  }
  reuseSocket(socket, request) {
    this.agent.reuseSocket(socket, request);
  }
  getName(options) {
    return this.agent.getName(options);
  }
};

// src/agent/transform-headers-agent.ts
var { _storeHeader } = import_node_http3.OutgoingMessage.prototype;
var generator = new HeaderGenerator();
var TransformHeadersAgent = class extends WrappedAgent {
  static {
    __name(this, "TransformHeadersAgent");
  }
  // Rewritten from https://github.com/nodejs/node/blob/533cafcf7e3ab72e98a2478bc69aedfdf06d3a5e/lib/_http_outgoing.js#L442-L479
  /**
   * Transforms the request via header normalization.
   */
  transformRequest(request, { sortHeaders }) {
    const headers = {};
    const hasConnection = request.hasHeader("connection");
    const hasContentLength = request.hasHeader("content-length");
    const hasTransferEncoding = request.hasHeader("transfer-encoding");
    const hasTrailer = request.hasHeader("trailer");
    const keys2 = request.getHeaderNames();
    for (const key of keys2) {
      if (key.toLowerCase().startsWith("x-")) {
        headers[key] = request.getHeader(key);
      } else {
        headers[this.toPascalCase(key)] = request.getHeader(key);
      }
      if (sortHeaders) {
        request.removeHeader(key);
      }
    }
    const typedRequest = request;
    if (!hasConnection) {
      const shouldSendKeepAlive = request.shouldKeepAlive && (hasContentLength || request.useChunkedEncodingByDefault || typedRequest.agent);
      if (shouldSendKeepAlive) {
        headers.Connection = "keep-alive";
      } else {
        headers.Connection = "close";
      }
    }
    if (!hasContentLength && !hasTransferEncoding) {
      if (!hasTrailer && !typedRequest._removedContLen && typeof typedRequest._contentLength === "number") {
        headers["Content-Length"] = typedRequest._contentLength;
      } else if (!typedRequest._removedTE) {
        headers["Transfer-Encoding"] = "chunked";
      }
    }
    const transformedHeaders = sortHeaders ? generator.orderHeaders(headers) : headers;
    for (const [key, value] of Object.entries(transformedHeaders)) {
      request.setHeader(key, value);
    }
  }
  addRequest(request, options) {
    const typedRequest = request;
    typedRequest._storeHeader = (...args) => {
      this.transformRequest(request, { sortHeaders: true });
      return _storeHeader.call(request, ...args);
    };
    options.secureEndpoint = options.protocol === "https:";
    return super.addRequest(request, options);
  }
  toPascalCase(header) {
    return header.split("-").map((part) => {
      return part[0].toUpperCase() + part.slice(1).toLowerCase();
    }).join("-");
  }
};

// src/hooks/browser-headers.ts
var import_http2_wrapper4 = __toESM(require_source());

// src/resolve-protocol.ts
var import_node_crypto3 = require("node:crypto");
var import_node_net3 = require("node:net");
var import_node_tls3 = __toESM(require("node:tls"));
var import_node_url4 = require("node:url");
var import_http2_wrapper3 = __toESM(require_source());

// node_modules/quick-lru/index.js
var isValidMaxSize = /* @__PURE__ */ __name((value) => typeof value === "number" && value > 0 && (Number.isInteger(value) || value === Infinity), "isValidMaxSize");
var hasExpiry = /* @__PURE__ */ __name((item) => item.expiry !== void 0 && !Number.isNaN(item.expiry), "hasExpiry");
var MODE_KEYS = 0;
var MODE_VALUES = 1;
var MODE_ENTRIES = 2;
var MODE_ITEMS = 3;
var INVALID_MAX_SIZE_MESSAGE = "`maxSize` must be a whole number greater than 0 or `Infinity`";
var QuickLRU = class extends Map {
  static {
    __name(this, "QuickLRU");
  }
  #cache = /* @__PURE__ */ new Map();
  #oldCache = /* @__PURE__ */ new Map();
  #maxSize;
  #maxAge;
  #onEviction;
  constructor(options = {}) {
    super();
    if (!isValidMaxSize(options.maxSize)) {
      throw new TypeError(INVALID_MAX_SIZE_MESSAGE);
    }
    if (typeof options.maxAge === "number" && !(options.maxAge > 0)) {
      throw new TypeError("`maxAge` must be a number greater than 0");
    }
    this.#maxSize = options.maxSize;
    this.#maxAge = typeof options.maxAge === "number" ? options.maxAge : Infinity;
    this.#onEviction = options.onEviction;
  }
  #emitEvictions(cache) {
    if (typeof this.#onEviction !== "function") {
      return;
    }
    const evictions = [...cache].filter(([key]) => !this.#cache.has(key) && !this.#oldCache.has(key));
    for (const [key, item] of evictions) {
      this.#onEviction(key, item.value);
    }
  }
  #deleteIfExpired(key, item) {
    if (hasExpiry(item) && item.expiry <= Date.now()) {
      const deleted = this.delete(key);
      if (deleted && typeof this.#onEviction === "function") {
        this.#onEviction(key, item.value);
      }
      return deleted;
    }
    return false;
  }
  // Returns the value, or `undefined` once the item has been removed as expired.
  #getItemValue(key, item) {
    return this.#deleteIfExpired(key, item) === false ? item.value : void 0;
  }
  #set(key, item) {
    this.#cache.set(key, item);
    if (this.#cache.size < this.#maxSize) {
      return;
    }
    const oldCache = this.#oldCache;
    this.#oldCache = this.#cache;
    this.#cache = /* @__PURE__ */ new Map();
    this.#emitEvictions(oldCache);
  }
  #moveToRecent(key, item) {
    this.#oldCache.delete(key);
    this.#set(key, item);
  }
  // The current item for `key`, or `undefined` if it is gone or has expired. The recent cache wins, since an old cache copy of a key that is in both is stale. Not a generator, since this runs once per item during iteration.
  #liveItem(key) {
    const item = this.#cache.get(key) ?? this.#oldCache.get(key);
    if (item !== void 0 && this.#deleteIfExpired(key, item) === false) {
      return item;
    }
  }
  // The current item for `key`, promoted to the recent cache when it was in the old one, or `undefined` when the key is missing or has expired. Only for the methods that refresh recency, since promoting is what separates them from `peek()`. One lookup per cache, since where the item is found decides the promotion. Not a generator, since this runs once per lookup.
  #getLiveItem(key) {
    let item = this.#cache.get(key);
    if (item === void 0) {
      item = this.#oldCache.get(key);
      if (item === void 0 || this.#deleteIfExpired(key, item)) {
        return;
      }
      this.#moveToRecent(key, item);
    } else if (this.#deleteIfExpired(key, item)) {
      return;
    }
    return item;
  }
  // The old cache keys that are not also in the recent cache, since an old copy of such a key is stale. A plain loop, since this runs once per item during iteration.
  #olderKeys() {
    const keys2 = [];
    for (const key of this.#oldCache.keys()) {
      if (!this.#cache.has(key)) {
        keys2.push(key);
      }
    }
    return keys2;
  }
  *#walk(mode, descending) {
    const keys2 = [...this.#olderKeys(), ...this.#cache.keys()];
    if (descending) {
      keys2.reverse();
    }
    for (const key of keys2) {
      const item = this.#liveItem(key);
      if (item === void 0) {
        continue;
      }
      if (mode === MODE_KEYS) {
        yield key;
      } else if (mode === MODE_VALUES) {
        yield item.value;
      } else if (mode === MODE_ITEMS) {
        yield [key, item];
      } else {
        yield [key, item.value];
      }
    }
  }
  // For tests. Public on purpose, so the test suite can see where an item lives.
  // eslint-disable-next-line unicorn/prefer-private-class-fields
  get __oldCache() {
    return this.#oldCache;
  }
  get(key) {
    const item = this.#getLiveItem(key);
    return item === void 0 ? void 0 : item.value;
  }
  getOrInsert(key, value) {
    const item = this.#getLiveItem(key);
    if (item === void 0) {
      this.set(key, value);
      return value;
    }
    return item.value;
  }
  getOrInsertComputed(key, callback) {
    const item = this.#getLiveItem(key);
    if (item === void 0) {
      const value = callback(key);
      this.set(key, value);
      return value;
    }
    return item.value;
  }
  set(key, value, { maxAge = this.#maxAge } = {}) {
    const expiry = typeof maxAge === "number" && maxAge !== Infinity ? Date.now() + maxAge : void 0;
    this.#set(key, { value, expiry });
    return this;
  }
  has(key) {
    const item = this.#cache.get(key) ?? this.#oldCache.get(key);
    return item !== void 0 && !this.#deleteIfExpired(key, item);
  }
  peek(key) {
    const item = this.#cache.get(key) ?? this.#oldCache.get(key);
    return item === void 0 ? void 0 : this.#getItemValue(key, item);
  }
  expiresIn(key) {
    const item = this.#cache.get(key) ?? this.#oldCache.get(key);
    if (item) {
      return hasExpiry(item) ? item.expiry - Date.now() : Infinity;
    }
  }
  delete(key) {
    const deleted = this.#cache.delete(key);
    return this.#oldCache.delete(key) || deleted;
  }
  clear() {
    this.#cache.clear();
    this.#oldCache.clear();
  }
  resize(newSize) {
    if (!isValidMaxSize(newSize)) {
      throw new TypeError(INVALID_MAX_SIZE_MESSAGE);
    }
    const items = [...this.#walk(MODE_ITEMS)];
    const removeCount = items.length - newSize;
    if (removeCount < 0) {
      this.#cache = new Map(items);
      this.#oldCache = /* @__PURE__ */ new Map();
    } else {
      this.#oldCache = new Map(items.slice(removeCount));
      this.#cache = /* @__PURE__ */ new Map();
    }
    this.#maxSize = newSize;
    if (removeCount > 0) {
      this.#emitEvictions(items.slice(0, removeCount));
    }
  }
  evict(count = 1) {
    const requested = Number(count);
    if (!requested || requested <= 0) {
      return;
    }
    const live = [...this.#walk(MODE_ITEMS)];
    const evictCount = Math.min(Math.trunc(requested), Math.max(live.length - 1, 0));
    const evicted = [];
    for (const [key] of live.slice(0, evictCount)) {
      const item = this.#cache.get(key) ?? this.#oldCache.get(key);
      if (item !== void 0 && this.delete(key)) {
        evicted.push([key, item]);
      }
    }
    this.#emitEvictions(evicted);
  }
  keys() {
    return this.#walk(MODE_KEYS);
  }
  values() {
    return this.#walk(MODE_VALUES);
  }
  [Symbol.iterator]() {
    return this.entriesAscending();
  }
  entriesDescending() {
    return this.#walk(MODE_ENTRIES, true);
  }
  entriesAscending() {
    return this.#walk(MODE_ENTRIES);
  }
  get size() {
    const recentSize = this.#cache.size;
    const olderSize = this.#oldCache.size;
    if (recentSize === 0 || olderSize === 0) {
      return Math.min(recentSize + olderSize, this.#maxSize);
    }
    let walked = this.#cache;
    let checked = this.#oldCache;
    if (olderSize < recentSize) {
      walked = this.#oldCache;
      checked = this.#cache;
    }
    let duplicates = 0;
    for (const key of walked.keys()) {
      if (checked.has(key)) {
        duplicates++;
      }
    }
    return Math.min(recentSize + olderSize - duplicates, this.#maxSize);
  }
  get maxSize() {
    return this.#maxSize;
  }
  get maxAge() {
    return this.#maxAge;
  }
  entries() {
    return this.entriesAscending();
  }
  forEach(callbackFunction, thisArgument = this) {
    for (const [key, value] of this.entriesAscending()) {
      callbackFunction.call(thisArgument, value, key, this);
    }
  }
  get [Symbol.toStringTag]() {
    return "QuickLRU";
  }
  toString() {
    return `QuickLRU(${this.size}/${this.maxSize})`;
  }
  [/* @__PURE__ */ Symbol.for("nodejs.util.inspect.custom")]() {
    return this.toString();
  }
};

// src/hooks/proxy.ts
var import_http2_wrapper2 = __toESM(require_source());
var import_node_url3 = require("node:url");

// src/agent/h1-proxy-agent.ts
var import_node_http4 = __toESM(require("node:http"));
var import_node_https2 = __toESM(require("node:https"));
var import_node_net2 = require("node:net");
var import_node_tls2 = __toESM(require("node:tls"));
var import_node_url2 = require("node:url");

// src/auth.ts
function buildBasicAuthHeader(url) {
  if (!url.username && !url.password) {
    return null;
  }
  const username = decodeURIComponent(url.username ?? "");
  const password = decodeURIComponent(url.password ?? "");
  const basic = Buffer.from(`${username}:${password}`).toString("base64");
  return `Basic ${basic}`;
}
__name(buildBasicAuthHeader, "buildBasicAuthHeader");

// src/agent/h1-proxy-agent.ts
var initialize = /* @__PURE__ */ __name((self2, options) => {
  self2.proxy = typeof options.proxy === "string" ? new import_node_url2.URL(options.proxy) : options.proxy;
}, "initialize");
var getPort = /* @__PURE__ */ __name((url) => {
  if (url.port !== "") {
    return Number(url.port);
  }
  if (url.protocol === "http:") {
    return 80;
  }
  if (url.protocol === "https:") {
    return 443;
  }
  throw new Error(`Unexpected protocol: ${url.protocol}`);
}, "getPort");
var HttpRegularProxyAgent = class extends import_node_http4.default.Agent {
  static {
    __name(this, "HttpRegularProxyAgent");
  }
  proxy;
  constructor(options) {
    super(options);
    initialize(this, options);
  }
  addRequest(request, options) {
    if (options.socketPath) {
      super.addRequest(request, options);
      return;
    }
    let hostport = `${options.host}:${options.port}`;
    if ((0, import_node_net2.isIPv6)(options.host)) {
      hostport = `[${options.host}]:${options.port}`;
    }
    const url = new import_node_url2.URL(`${request.protocol}//${hostport}${request.path}`);
    options = {
      ...options,
      host: this.proxy.hostname,
      port: getPort(this.proxy)
    };
    request.path = url.href;
    const basic = buildBasicAuthHeader(this.proxy);
    if (basic) {
      request.setHeader("proxy-authorization", basic);
    }
    super.addRequest(request, options);
  }
};
var HttpProxyAgent = class extends import_node_http4.default.Agent {
  static {
    __name(this, "HttpProxyAgent");
  }
  proxy;
  constructor(options) {
    super(options);
    initialize(this, options);
  }
  // @ts-expect-error New @types/node patch has narrower types than the originally exported got-scraping interface
  createConnection(options, callback) {
    if (options.path) {
      super.createConnection(options, callback);
      return;
    }
    const fn = this.proxy.protocol === "https:" ? import_node_https2.default.request : import_node_http4.default.request;
    let hostport = `${options.host}:${options.port}`;
    if ((0, import_node_net2.isIPv6)(options.host)) {
      hostport = `[${options.host}]:${options.port}`;
    }
    const headers = {
      host: hostport
    };
    const basic = buildBasicAuthHeader(this.proxy);
    if (basic) {
      headers["proxy-authorization"] = basic;
      headers.authorization = basic;
    }
    const connectRequest = fn(this.proxy, {
      method: "CONNECT",
      headers,
      path: hostport,
      agent: false,
      rejectUnauthorized: false
    });
    connectRequest.once("connect", (response, socket, head) => {
      if (head.length > 0 || response.statusCode !== 200) {
        socket.destroy();
        const error = new Error(`The proxy responded with ${response.statusCode} ${response.statusMessage}: ${head.toString()}`);
        callback(error);
        return;
      }
      if (options.protocol === "https:") {
        let tlsSocket;
        try {
          tlsSocket = import_node_tls2.default.connect({
            ...options,
            socket
          });
        } catch (error) {
          socket.destroy();
          callback(error);
          return;
        }
        callback(void 0, tlsSocket);
        return;
      }
      callback(void 0, socket);
    });
    connectRequest.once("error", (error) => {
      callback(error);
    });
    connectRequest.end();
  }
};
var HttpsProxyAgent = class extends import_node_https2.default.Agent {
  static {
    __name(this, "HttpsProxyAgent");
  }
  proxy;
  constructor(options) {
    super(options);
    initialize(this, options);
  }
  // @ts-expect-error New @types/node patch has narrower types than the originally exported got-scraping interface
  createConnection(options, callback) {
    HttpProxyAgent.prototype.createConnection.call(this, options, callback);
  }
};

// src/hooks/proxy.ts
var http22 = import_http2_wrapper2.default;
var { auto } = import_http2_wrapper2.default;
var {
  HttpOverHttp2,
  HttpsOverHttp2,
  Http2OverHttp2,
  Http2OverHttps,
  Http2OverHttp
} = http22.proxies;
async function proxyHook(options) {
  const { context: { proxyUrl } } = options;
  if (proxyUrl) {
    const parsedProxy = new import_node_url3.URL(proxyUrl);
    validateProxyProtocol(parsedProxy.protocol);
    options.agent = await getAgents(parsedProxy, options.https.rejectUnauthorized);
  }
}
__name(proxyHook, "proxyHook");
var ProxyError = class extends Error {
  static {
    __name(this, "ProxyError");
  }
};
function validateProxyProtocol(protocol) {
  const isSupported = protocol === "http:" || protocol === "https:";
  if (!isSupported) {
    throw new ProxyError(`Proxy URL protocol "${protocol}" is not supported. Please use HTTP or HTTPS.`);
  }
}
__name(validateProxyProtocol, "validateProxyProtocol");
async function getAgents(parsedProxyUrl, rejectUnauthorized) {
  const headers = {};
  const basic = buildBasicAuthHeader(parsedProxyUrl);
  if (basic) {
    headers.authorization = basic;
    headers["proxy-authorization"] = basic;
  }
  const wrapperOptions = {
    proxyOptions: {
      url: parsedProxyUrl,
      headers,
      // Based on the got https.rejectUnauthorized option
      rejectUnauthorized
    },
    // The sockets won't be reused, no need to keep them
    maxFreeSockets: 0,
    maxEmptySessions: 0
  };
  const nativeOptions = {
    proxy: parsedProxyUrl,
    // The sockets won't be reused, no need to keep them
    maxFreeSockets: 0
  };
  let agent;
  if (parsedProxyUrl.protocol === "https:") {
    let alpnProtocol = "http/1.1";
    try {
      const result = await auto.resolveProtocol({
        host: parsedProxyUrl.hostname,
        port: parsedProxyUrl.port,
        rejectUnauthorized,
        ALPNProtocols: ["h2", "http/1.1"],
        servername: parsedProxyUrl.hostname
      });
      alpnProtocol = result.alpnProtocol;
    } catch {
    }
    const proxyIsHttp2 = alpnProtocol === "h2";
    if (proxyIsHttp2) {
      agent = {
        http: new TransformHeadersAgent(new HttpOverHttp2(wrapperOptions)),
        https: new TransformHeadersAgent(new HttpsOverHttp2(wrapperOptions)),
        http2: new Http2OverHttp2(wrapperOptions)
      };
    } else {
      agent = {
        // @ts-expect-error New @types/node patch has narrower types than the originally exported got-scraping interface
        http: new TransformHeadersAgent(new HttpProxyAgent(nativeOptions)),
        // @ts-expect-error New @types/node patch has narrower types than the originally exported got-scraping interface
        https: new TransformHeadersAgent(new HttpsProxyAgent(nativeOptions)),
        http2: new Http2OverHttps(wrapperOptions)
      };
    }
  } else {
    agent = {
      http: new TransformHeadersAgent(new HttpRegularProxyAgent(nativeOptions)),
      // @ts-expect-error New @types/node patch has narrower types than the originally exported got-scraping interface
      https: new TransformHeadersAgent(new HttpsProxyAgent(nativeOptions)),
      http2: new Http2OverHttp(wrapperOptions)
    };
  }
  return agent;
}
__name(getAgents, "getAgents");

// src/resolve-protocol.ts
var { auto: auto2 } = import_http2_wrapper3.default;
var connect = /* @__PURE__ */ __name(async (proxyUrl, options, callback) => new Promise((resolve, reject) => {
  let host = `${options.host}:${options.port}`;
  if ((0, import_node_net3.isIPv6)(options.host)) {
    host = `[${options.host}]:${options.port}`;
  }
  void (async () => {
    try {
      const headers = {
        host
      };
      const url = new import_node_url4.URL(proxyUrl);
      const basic = buildBasicAuthHeader(url);
      if (basic) {
        headers.authorization = basic;
        headers["proxy-authorization"] = basic;
      }
      const request = await auto2(url, {
        method: "CONNECT",
        headers,
        path: host,
        // TODO: this property doesn't exist according to the types
        pathname: host,
        rejectUnauthorized: false
      });
      request.end();
      request.once("error", reject);
      request.once("connect", (response, socket, head) => {
        if (response.statusCode !== 200 || head.length > 0) {
          reject(new ProxyError(`Proxy responded with ${response.statusCode} ${response.statusMessage}: ${head.length} bytes.

Below is the first 100 bytes of the proxy response body:
${head.toString("utf8", 0, 100)}`, { cause: head.toString("utf8") }));
          socket.destroy();
          return;
        }
        const tlsSocket = import_node_tls3.default.connect({
          ...options,
          socket
        }, callback);
        resolve(tlsSocket);
      });
    } catch (error) {
      reject(error);
    }
  })();
}), "connect");
var createCaches = /* @__PURE__ */ __name(() => ({
  protocolCache: new QuickLRU({ maxSize: 1e3 }),
  resolveAlpnQueue: /* @__PURE__ */ new Map()
}), "createCaches");
var PROTOCOL_CACHE_BY_PROXY_URL = new QuickLRU({ maxSize: 100 });
var defaults2 = createCaches();
var createResolveProtocol = /* @__PURE__ */ __name((proxyUrl, sessionData, timeout) => {
  let { protocolCache, resolveAlpnQueue } = defaults2;
  if (sessionData) {
    if (!sessionData.protocolCache || !sessionData.resolveAlpnQueue) {
      Object.assign(sessionData, createCaches());
    }
    protocolCache = sessionData.protocolCache;
    resolveAlpnQueue = sessionData.resolveAlpnQueue;
  } else {
    const cacheKey = (0, import_node_crypto3.createHash)("sha256").update(proxyUrl).digest("hex");
    const perProxyCaches = PROTOCOL_CACHE_BY_PROXY_URL.get(cacheKey) ?? createCaches();
    PROTOCOL_CACHE_BY_PROXY_URL.set(cacheKey, perProxyCaches);
    ({ protocolCache, resolveAlpnQueue } = perProxyCaches);
  }
  const connectWithProxy = /* @__PURE__ */ __name(async (pOptions, pCallback) => {
    return connect(proxyUrl, pOptions, pCallback);
  }, "connectWithProxy");
  const resolveProtocol = auto2.createResolveProtocol(
    protocolCache,
    resolveAlpnQueue,
    connectWithProxy
  );
  return async (...args) => resolveProtocol({
    ...args[0],
    timeout
  });
}, "createResolveProtocol");

// src/hooks/browser-headers.ts
function mergeHeaders(original, overrides) {
  const fixedHeaders = /* @__PURE__ */ new Map();
  for (const entry of Object.entries(original)) {
    fixedHeaders.set(entry[0].toLowerCase(), entry);
  }
  for (const entry of Object.entries(overrides)) {
    fixedHeaders.set(entry[0].toLowerCase(), entry);
  }
  return Object.fromEntries(fixedHeaders.values());
}
__name(mergeHeaders, "mergeHeaders");
var getResolveProtocolFunction = /* @__PURE__ */ __name((options, proxyUrl, sessionData) => {
  const { resolveProtocol } = options;
  if (resolveProtocol) {
    return resolveProtocol;
  }
  if (proxyUrl) {
    return createResolveProtocol(proxyUrl, sessionData, Math.min(options?.timeout?.connect ?? 6e4, options?.timeout?.request ?? 6e4));
  }
  return (...args) => import_http2_wrapper4.default.auto.resolveProtocol({
    ...args[0],
    timeout: Math.min(options?.timeout?.connect ?? 6e4, options?.timeout?.request ?? 6e4)
  });
}, "getResolveProtocolFunction");
async function browserHeadersHook(options) {
  const { context: context2 } = options;
  const {
    headerGeneratorOptions,
    useHeaderGenerator,
    headerGenerator,
    proxyUrl
  } = context2;
  const sessionData = context2.sessionData;
  if (!useHeaderGenerator || !headerGenerator) return;
  const createHeadersPair = /* @__PURE__ */ __name(() => ({
    1: headerGenerator.getHeaders({
      httpVersion: "1",
      ...headerGeneratorOptions
    }),
    2: headerGenerator.getHeaders({
      httpVersion: "2",
      ...headerGeneratorOptions
    })
  }), "createHeadersPair");
  const url = options.url;
  const resolveProtocol = getResolveProtocolFunction(options, proxyUrl, sessionData);
  let alpnProtocol;
  if (url.protocol === "https:") {
    alpnProtocol = (await resolveProtocol({
      host: url.hostname,
      port: url.port || 443,
      rejectUnauthorized: false,
      ALPNProtocols: ["h2", "http/1.1"],
      servername: url.hostname
    })).alpnProtocol;
  }
  const httpVersion = alpnProtocol === "h2" ? "2" : "1";
  let generatedHeaders;
  if (sessionData) {
    if (!sessionData.headers) {
      sessionData.headers = createHeadersPair();
    }
    generatedHeaders = sessionData.headers[httpVersion];
  } else {
    generatedHeaders = headerGenerator.getHeaders({
      httpVersion,
      ...headerGeneratorOptions
    });
  }
  if (!options.decompress) {
    for (const key of Object.keys(generatedHeaders)) {
      if (key.toLowerCase() === "accept-encoding") {
        delete generatedHeaders[key];
      }
    }
  }
  options.headers = mergeHeaders(generatedHeaders, options.headers);
}
__name(browserHeadersHook, "browserHeadersHook");

// src/hooks/custom-options.ts
function customOptionsHook(raw, options) {
  const typedRaw = raw;
  const names = [
    "proxyUrl",
    "headerGeneratorOptions",
    "useHeaderGenerator",
    "insecureHTTPParser",
    "sessionToken"
  ];
  for (const name of names) {
    if (name in raw) {
      options.context[name] = typedRaw[name];
      delete typedRaw[name];
    }
  }
}
__name(customOptionsHook, "customOptionsHook");

// src/hooks/fix-decompress.ts
var import_node_zlib2 = __toESM(require("node:zlib"));
var import_node_stream5 = require("node:stream");
var onResponse = /* @__PURE__ */ __name((response, propagate) => {
  const encoding = response.headers["content-encoding"]?.toLowerCase();
  const zlibOptions = {
    flush: import_node_zlib2.default.constants.Z_SYNC_FLUSH,
    finishFlush: import_node_zlib2.default.constants.Z_SYNC_FLUSH
  };
  const useDecompressor = /* @__PURE__ */ __name((decompressor) => {
    delete response.headers["content-encoding"];
    const result = new import_node_stream5.PassThrough({
      autoDestroy: false,
      destroy(error, callback) {
        response.destroy();
        callback(error);
      }
    });
    decompressor.once("error", (error) => {
      result.destroy(error);
    });
    response.pipe(decompressor).pipe(result);
    propagate(mimicResponse(response, result));
  }, "useDecompressor");
  if (encoding === "gzip" || encoding === "x-gzip") {
    useDecompressor(import_node_zlib2.default.createGunzip(zlibOptions));
  } else if (encoding === "deflate" || encoding === "x-deflate") {
    let read = false;
    response.once("data", (chunk2) => {
      read = true;
      response.unshift(chunk2);
      const decompressor = (chunk2[0] & 15) === 8 ? import_node_zlib2.default.createInflate() : import_node_zlib2.default.createInflateRaw();
      useDecompressor(decompressor);
    });
    response.once("end", () => {
      if (!read) {
        propagate(response);
      }
    });
  } else if (encoding === "br") {
    let read = false;
    response.once("data", (chunk2) => {
      read = true;
      response.unshift(chunk2);
      const decompressor = import_node_zlib2.default.createBrotliDecompress();
      useDecompressor(decompressor);
    });
    response.once("end", () => {
      if (!read) {
        propagate(response);
      }
    });
  } else {
    propagate(response);
  }
}, "onResponse");
var fixDecompress = /* @__PURE__ */ __name((options, next) => {
  const result = next(options);
  result.on("request", (request) => {
    const emit = request.emit.bind(request);
    request.emit = (event, ...args) => {
      if (event === "response" && options.decompress) {
        const response = args[0];
        const emitted = request.listenerCount("response") !== 0;
        onResponse(response, (fixedResponse) => {
          emit("response", fixedResponse);
        });
        return emitted;
      }
      return emit(event, ...args);
    };
  });
  return result;
}, "fixDecompress");

// src/hooks/http2.ts
var import_http2_wrapper5 = __toESM(require_source());
var { auto: auto3 } = import_http2_wrapper5.default;
function http2Hook(options) {
  const { proxyUrl, sessionData } = options.context;
  if (options.http2 && options.url.protocol !== "http:") {
    options.request = (url, requestOptions, callback) => {
      const typedRequestOptions = requestOptions;
      if (proxyUrl) {
        typedRequestOptions.resolveProtocol = createResolveProtocol(
          proxyUrl,
          sessionData,
          Math.min(options?.timeout?.connect ?? 6e4, options?.timeout?.request ?? 6e4)
        );
      }
      return auto3(url, typedRequestOptions, callback);
    };
  } else {
    options.request = void 0;
  }
}
__name(http2Hook, "http2Hook");

// src/hooks/insecure-parser.ts
function insecureParserHook(options) {
  if (options.context.insecureHTTPParser !== void 0) {
    options._unixOptions = {
      // @ts-expect-error Private use
      ...options._unixOptions,
      insecureHTTPParser: options.context.insecureHTTPParser
    };
  }
}
__name(insecureParserHook, "insecureParserHook");

// node_modules/callsites/index.js
function callsites() {
  const _prepareStackTrace = Error.prepareStackTrace;
  try {
    let result = [];
    Error.prepareStackTrace = (_, callSites) => {
      const callSitesWithoutCurrent = callSites.slice(1);
      result = callSitesWithoutCurrent;
      return callSitesWithoutCurrent;
    };
    new Error().stack;
    return result;
  } finally {
    Error.prepareStackTrace = _prepareStackTrace;
  }
}
__name(callsites, "callsites");

// node_modules/ow/dist/utils/infer-label.js
var import_node_fs = __toESM(require("node:fs"), 1);

// node_modules/environment/index.js
var isBrowser = globalThis.window?.document !== void 0;
var isNode = globalThis.process?.versions?.node !== void 0;
var isBun = globalThis.process?.versions?.bun !== void 0;
var isDeno = globalThis.Deno?.version?.deno !== void 0;
var isElectron = globalThis.process?.versions?.electron !== void 0;
var isJsDom = globalThis.navigator?.userAgent?.includes("jsdom") === true;
var isWebWorker = typeof WorkerGlobalScope !== "undefined" && globalThis instanceof WorkerGlobalScope;
var isDedicatedWorker = typeof DedicatedWorkerGlobalScope !== "undefined" && globalThis instanceof DedicatedWorkerGlobalScope;
var isSharedWorker = typeof SharedWorkerGlobalScope !== "undefined" && globalThis instanceof SharedWorkerGlobalScope;
var isServiceWorker = typeof ServiceWorkerGlobalScope !== "undefined" && globalThis instanceof ServiceWorkerGlobalScope;
var platform = globalThis.navigator?.userAgentData?.platform;
var isMacOs = platform === "macOS" || globalThis.navigator?.platform === "MacIntel" || globalThis.navigator?.userAgent?.includes(" Mac ") === true || globalThis.process?.platform === "darwin";
var isWindows = platform === "Windows" || globalThis.navigator?.platform === "Win32" || globalThis.process?.platform === "win32";
var isLinux = platform === "Linux" || globalThis.navigator?.platform?.startsWith("Linux") === true || globalThis.navigator?.userAgent?.includes(" Linux ") === true || globalThis.process?.platform === "linux";
var isIos = platform === "iOS" || globalThis.navigator?.platform === "MacIntel" && globalThis.navigator?.maxTouchPoints > 1 || /iPad|iPhone|iPod/.test(globalThis.navigator?.platform);
var isAndroid = platform === "Android" || globalThis.navigator?.platform === "Android" || globalThis.navigator?.userAgent?.includes(" Android ") === true || globalThis.process?.platform === "android";

// node_modules/reserved-identifiers/index.js
var identifiers = [
  // Keywords
  "await",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "debugger",
  "default",
  "delete",
  "do",
  "else",
  "enum",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "function",
  "if",
  "import",
  "in",
  "instanceof",
  "new",
  "null",
  "return",
  "super",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "typeof",
  "var",
  "void",
  "while",
  "with",
  "yield",
  // Future reserved keywords (strict mode)
  "implements",
  "interface",
  "let",
  "package",
  "private",
  "protected",
  "public",
  "static",
  // Not keywords, but still restricted
  "arguments",
  "eval"
];
var globalProperties = [
  "globalThis",
  "Infinity",
  "NaN",
  "undefined"
];
function reservedIdentifiers({ includeGlobalProperties = false } = {}) {
  return /* @__PURE__ */ new Set([
    ...identifiers,
    ...includeGlobalProperties ? globalProperties : []
  ]);
}
__name(reservedIdentifiers, "reservedIdentifiers");

// node_modules/identifier-regex/index.js
var baseRegex = /[$_\p{ID_Start}][$_\u200C\u200D\p{ID_Continue}]*/u;
var boundaryLookbehind = "(?<![@#$_\\p{ID_Continue}\\p{ID_Start}])";
var reservedLookahead = `(?!(?:${[...reservedIdentifiers({ includeGlobalProperties: true })].join("|")})(?![$_\\p{ID_Continue}]))`;
var regexes = /* @__PURE__ */ new Map();
function identifierRegex({ exact: exact2 = true, checkReserved = true } = {}) {
  const key = `${exact2}${checkReserved}`;
  let regex = regexes.get(key);
  if (!regex) {
    const pattern = `${boundaryLookbehind}${checkReserved ? reservedLookahead : ""}${baseRegex.source}`;
    regex = new RegExp(exact2 ? `^${pattern}$` : pattern, "u");
    regexes.set(key, regex);
  }
  return regex;
}
__name(identifierRegex, "identifierRegex");

// node_modules/function-timeout/index.js
var import_node_vm = __toESM(require("node:vm"), 1);
var script = new import_node_vm.default.Script("returnValue = functionToRun()");
function functionTimeout(function_, { timeout, context: context2 = import_node_vm.default.createContext() } = {}) {
  const wrappedFunction = /* @__PURE__ */ __name((...arguments_) => {
    context2.functionToRun = () => function_(...arguments_);
    script.runInNewContext(context2, { timeout });
    return context2.returnValue;
  }, "wrappedFunction");
  Object.defineProperty(wrappedFunction, "name", {
    value: `functionTimeout(${function_.name || "<anonymous>"})`,
    configurable: true
  });
  return wrappedFunction;
}
__name(functionTimeout, "functionTimeout");
function isTimeoutError(error) {
  return error?.code === "ERR_SCRIPT_EXECUTION_TIMEOUT";
}
__name(isTimeoutError, "isTimeoutError");

// node_modules/web-worker/src/node/index.js
var import_url = require("url");
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_vm = __toESM(require("vm"), 1);
var import_worker_threads = __toESM(require("worker_threads"), 1);
var import_meta = {};
var WORKER = /* @__PURE__ */ Symbol.for("worker");
var EVENTS = /* @__PURE__ */ Symbol.for("events");
var EventTarget = class {
  static {
    __name(this, "EventTarget");
  }
  constructor() {
    Object.defineProperty(this, EVENTS, {
      value: /* @__PURE__ */ new Map()
    });
  }
  dispatchEvent(event) {
    event.target = event.currentTarget = this;
    if (this["on" + event.type]) {
      try {
        this["on" + event.type](event);
      } catch (err) {
        console.error(err);
      }
    }
    const list = this[EVENTS].get(event.type);
    if (list == null) return;
    list.forEach((handler) => {
      try {
        handler.call(this, event);
      } catch (err) {
        console.error(err);
      }
    });
  }
  addEventListener(type, fn) {
    let events = this[EVENTS].get(type);
    if (!events) this[EVENTS].set(type, events = []);
    events.push(fn);
  }
  removeEventListener(type, fn) {
    let events = this[EVENTS].get(type);
    if (events) {
      const index = events.indexOf(fn);
      if (index !== -1) events.splice(index, 1);
    }
  }
};
function Event(type, target) {
  this.type = type;
  this.timeStamp = Date.now();
  this.target = this.currentTarget = this.data = null;
}
__name(Event, "Event");
var node_default = typeof Worker === "function" ? Worker : import_worker_threads.default.isMainThread ? mainThread() : workerThread();
var baseUrl = (0, import_url.pathToFileURL)(process.cwd() + "/");
function mainThread() {
  class Worker2 extends EventTarget {
    static {
      __name(this, "Worker");
    }
    constructor(url, options) {
      super();
      const { name, type } = options || {};
      url += "";
      let mod2;
      if (/^data:/.test(url)) {
        mod2 = url;
      } else {
        mod2 = (0, import_url.fileURLToPath)(new import_url.URL(url, baseUrl));
      }
      const worker = new import_worker_threads.default.Worker(
        (0, import_url.fileURLToPath)(import_meta.url),
        { workerData: { mod: mod2, name, type } }
      );
      Object.defineProperty(this, WORKER, {
        value: worker
      });
      worker.on("message", (data) => {
        const event = new Event("message");
        event.data = data;
        this.dispatchEvent(event);
      });
      worker.on("error", (error) => {
        error.type = "error";
        this.dispatchEvent(error);
      });
      worker.on("exit", () => {
        this.dispatchEvent(new Event("close"));
      });
    }
    postMessage(data, transferList) {
      this[WORKER].postMessage(data, transferList);
    }
    terminate() {
      this[WORKER].terminate();
    }
  }
  Worker2.prototype.onmessage = Worker2.prototype.onerror = Worker2.prototype.onclose = null;
  return Worker2;
}
__name(mainThread, "mainThread");
function workerThread() {
  if (typeof global.WorkerGlobalScope === "function") {
    return;
  }
  let { mod: mod2, name, type } = import_worker_threads.default.workerData;
  if (!mod2) return mainThread();
  const self2 = global.self = global;
  let q = [];
  function flush() {
    const buffered = q;
    q = null;
    buffered.forEach((event) => {
      self2.dispatchEvent(event);
    });
  }
  __name(flush, "flush");
  import_worker_threads.default.parentPort.on("message", (data) => {
    const event = new Event("message");
    event.data = data;
    if (q == null) self2.dispatchEvent(event);
    else q.push(event);
  });
  import_worker_threads.default.parentPort.on("error", (err) => {
    err.type = "Error";
    self2.dispatchEvent(err);
  });
  class WorkerGlobalScope2 extends EventTarget {
    static {
      __name(this, "WorkerGlobalScope");
    }
    postMessage(data, transferList) {
      import_worker_threads.default.parentPort.postMessage(data, transferList);
    }
    // Emulates https://developer.mozilla.org/en-US/docs/Web/API/DedicatedWorkerGlobalScope/close
    close() {
      process.exit();
    }
    importScripts() {
      for (let i2 = 0; i2 < arguments.length; i2++) {
        const url = arguments[i2];
        let code;
        if (/^data:/.test(url)) {
          code = parseDataUrl(url).data;
        } else {
          code = import_fs.default.readFileSync(
            new import_url.URL(import_path.default.posix.normalize(url), (0, import_url.pathToFileURL)(mod2)),
            "utf-8"
          );
        }
        import_vm.default.runInThisContext(code, { filename: url });
      }
    }
  }
  let proto = Object.getPrototypeOf(global);
  delete proto.constructor;
  Object.defineProperties(WorkerGlobalScope2.prototype, proto);
  proto = Object.setPrototypeOf(global, new WorkerGlobalScope2());
  ["postMessage", "addEventListener", "removeEventListener", "dispatchEvent"].forEach((fn) => {
    proto[fn] = proto[fn].bind(global);
  });
  global.name = name;
  global.WorkerGlobalScope = WorkerGlobalScope2;
  const isDataUrl = /^data:/.test(mod2);
  if (type === "module") {
    (isDataUrl ? import(mod2) : import((0, import_url.pathToFileURL)(mod2))).catch((err) => {
      if (isDataUrl && err.message === "Not supported") {
        console.warn("Worker(): Importing data: URLs requires Node 12.10+. Falling back to classic worker.");
        return evaluateDataUrl(mod2, name);
      }
      console.error(err);
    }).then(flush);
  } else {
    try {
      if (/^data:/.test(mod2)) {
        evaluateDataUrl(mod2, name);
      } else {
        global.importScripts(mod2);
      }
    } catch (err) {
      console.error(err);
    }
    Promise.resolve().then(flush);
  }
}
__name(workerThread, "workerThread");
function evaluateDataUrl(url, name) {
  const { data } = parseDataUrl(url);
  return import_vm.default.runInThisContext(data, {
    filename: "worker.<" + (name || "data:") + ">"
  });
}
__name(evaluateDataUrl, "evaluateDataUrl");
function parseDataUrl(url) {
  let [m, type, encoding, data] = url.match(/^data: *([^;,]*)(?: *; *([^,]*))? *,(.*)$/) || [];
  if (!m) throw Error("Invalid Data URL.");
  data = decodeURIComponent(data);
  if (encoding) switch (encoding.toLowerCase()) {
    case "base64":
      data = Buffer.from(data, "base64").toString();
      break;
    default:
      throw Error('Unknown Data URL encoding "' + encoding + '"');
  }
  return { type, data };
}
__name(parseDataUrl, "parseDataUrl");

// node_modules/p-timeout/index.js
var TimeoutError3 = class extends Error {
  static {
    __name(this, "TimeoutError");
  }
  constructor(message) {
    super(message);
    this.name = "TimeoutError";
  }
};
var AbortError2 = class extends Error {
  static {
    __name(this, "AbortError");
  }
  constructor(message) {
    super();
    this.name = "AbortError";
    this.message = message;
  }
};
var getDOMException = /* @__PURE__ */ __name((errorMessage) => globalThis.DOMException === void 0 ? new AbortError2(errorMessage) : new DOMException(errorMessage), "getDOMException");
var getAbortedReason = /* @__PURE__ */ __name((signal) => {
  const reason = signal.reason === void 0 ? getDOMException("This operation was aborted.") : signal.reason;
  return reason instanceof Error ? reason : getDOMException(reason);
}, "getAbortedReason");
function pTimeout(promise, options) {
  const {
    milliseconds,
    fallback,
    message,
    customTimers = { setTimeout, clearTimeout }
  } = options;
  let timer2;
  let abortHandler;
  const wrappedPromise = new Promise((resolve, reject) => {
    if (typeof milliseconds !== "number" || Math.sign(milliseconds) !== 1) {
      throw new TypeError(`Expected \`milliseconds\` to be a positive number, got \`${milliseconds}\``);
    }
    if (options.signal) {
      const { signal } = options;
      if (signal.aborted) {
        reject(getAbortedReason(signal));
      }
      abortHandler = /* @__PURE__ */ __name(() => {
        reject(getAbortedReason(signal));
      }, "abortHandler");
      signal.addEventListener("abort", abortHandler, { once: true });
    }
    if (milliseconds === Number.POSITIVE_INFINITY) {
      promise.then(resolve, reject);
      return;
    }
    const timeoutError = new TimeoutError3();
    timer2 = customTimers.setTimeout.call(void 0, () => {
      if (fallback) {
        try {
          resolve(fallback());
        } catch (error) {
          reject(error);
        }
        return;
      }
      if (typeof promise.cancel === "function") {
        promise.cancel();
      }
      if (message === false) {
        resolve();
      } else if (message instanceof Error) {
        reject(message);
      } else {
        timeoutError.message = message ?? `Promise timed out after ${milliseconds} milliseconds`;
        reject(timeoutError);
      }
    }, milliseconds);
    (async () => {
      try {
        resolve(await promise);
      } catch (error) {
        reject(error);
      }
    })();
  });
  const cancelablePromise = wrappedPromise.finally(() => {
    cancelablePromise.clear();
    if (abortHandler && options.signal) {
      options.signal.removeEventListener("abort", abortHandler);
    }
  });
  cancelablePromise.clear = () => {
    customTimers.clearTimeout.call(void 0, timer2);
    timer2 = void 0;
  };
  return cancelablePromise;
}
__name(pTimeout, "pTimeout");

// node_modules/p-event/index.js
var normalizeEmitter = /* @__PURE__ */ __name((emitter) => {
  const addListener = emitter.addEventListener || emitter.on || emitter.addListener;
  const removeListener = emitter.removeEventListener || emitter.off || emitter.removeListener;
  if (!addListener || !removeListener) {
    throw new TypeError("Emitter is not compatible");
  }
  return {
    addListener: addListener.bind(emitter),
    removeListener: removeListener.bind(emitter)
  };
}, "normalizeEmitter");
function pEventMultiple(emitter, event, options) {
  let cancel;
  const returnValue = new Promise((resolve, reject) => {
    options = {
      rejectionEvents: ["error"],
      multiArgs: false,
      resolveImmediately: false,
      ...options
    };
    if (!(options.count >= 0 && (options.count === Number.POSITIVE_INFINITY || Number.isInteger(options.count)))) {
      throw new TypeError("The `count` option should be at least 0 or more");
    }
    options.signal?.throwIfAborted();
    const events = [event].flat();
    const items = [];
    const { addListener, removeListener } = normalizeEmitter(emitter);
    const onItem = /* @__PURE__ */ __name((...arguments_) => {
      const value = options.multiArgs ? arguments_ : arguments_[0];
      if (options.filter && !options.filter(value)) {
        return;
      }
      items.push(value);
      if (options.count === items.length) {
        cancel();
        resolve(items);
      }
    }, "onItem");
    const rejectHandler = /* @__PURE__ */ __name((error) => {
      cancel();
      reject(error);
    }, "rejectHandler");
    cancel = /* @__PURE__ */ __name(() => {
      for (const event2 of events) {
        removeListener(event2, onItem);
      }
      for (const rejectionEvent of options.rejectionEvents) {
        removeListener(rejectionEvent, rejectHandler);
      }
    }, "cancel");
    for (const event2 of events) {
      addListener(event2, onItem);
    }
    for (const rejectionEvent of options.rejectionEvents) {
      addListener(rejectionEvent, rejectHandler);
    }
    if (options.signal) {
      options.signal.addEventListener("abort", () => {
        rejectHandler(options.signal.reason);
      }, { once: true });
    }
    if (options.resolveImmediately) {
      resolve(items);
    }
  });
  returnValue.cancel = cancel;
  if (typeof options.timeout === "number") {
    const timeout = pTimeout(returnValue, { milliseconds: options.timeout });
    timeout.cancel = cancel;
    return timeout;
  }
  return returnValue;
}
__name(pEventMultiple, "pEventMultiple");
function pEvent(emitter, event, options) {
  if (typeof options === "function") {
    options = { filter: options };
  }
  options = {
    ...options,
    count: 1,
    resolveImmediately: false
  };
  const arrayPromise = pEventMultiple(emitter, event, options);
  const promise = arrayPromise.then((array) => array[0]);
  promise.cancel = arrayPromise.cancel;
  return promise;
}
__name(pEvent, "pEvent");

// node_modules/make-asynchronous/index.js
var isNode2 = Boolean(globalThis.process?.versions?.node);
var makeBlob = /* @__PURE__ */ __name((content) => new globalThis.Blob([content], { type: "text/javascript" }), "makeBlob");
var makeDataUrl = /* @__PURE__ */ __name((content) => {
  const data = globalThis.Buffer.from(content).toString("base64");
  return `data:text/javascript;base64,${data}`;
}, "makeDataUrl");
function createWorker(content) {
  let url;
  let worker;
  const cleanup = /* @__PURE__ */ __name(() => {
    if (url) {
      URL.revokeObjectURL(url);
    }
    worker?.terminate();
  }, "cleanup");
  if (isNode2) {
    worker = new node_default(makeDataUrl(content), { type: "module" });
  } else {
    url = URL.createObjectURL(makeBlob(content));
    worker = new node_default(url, { type: "module" });
  }
  return {
    worker,
    cleanup
  };
}
__name(createWorker, "createWorker");
var makeContent = /* @__PURE__ */ __name((function_) => `
	globalThis.onmessage = async ({data: arguments_}) => {
		try {
			const output = await (${function_.toString()})(...arguments_);
			globalThis.postMessage({output});
		} catch (error) {
			globalThis.postMessage({error});
		}
	};
	`, "makeContent");
function makeAsynchronous(function_) {
  const content = makeContent(function_);
  const setup = /* @__PURE__ */ __name(() => createWorker(content), "setup");
  async function run({ worker, arguments_ }) {
    const promise = pEvent(worker, "message", {
      rejectionEvents: ["error", "messageerror"]
    });
    worker.postMessage(arguments_);
    const { data: { output, error } } = await promise;
    if (error) {
      throw error;
    }
    return output;
  }
  __name(run, "run");
  const fn = /* @__PURE__ */ __name(async (...arguments_) => {
    const { worker, cleanup } = setup();
    try {
      return await run({ arguments_, worker });
    } finally {
      cleanup();
    }
  }, "fn");
  fn.withSignal = (signal) => async (...arguments_) => {
    signal.throwIfAborted();
    const { worker, cleanup } = setup();
    const abortPromise = pEvent(signal, [], {
      rejectionEvents: ["abort"]
    });
    try {
      return await Promise.race([
        run({ arguments_, worker }),
        abortPromise
      ]);
    } catch (error) {
      signal.throwIfAborted();
      throw error;
    } finally {
      abortPromise.cancel();
      cleanup();
    }
  };
  return fn;
}
__name(makeAsynchronous, "makeAsynchronous");
var makeIterableContent = /* @__PURE__ */ __name((function_) => `
	const nothing = Symbol('nothing');
	let iterator = nothing;

	globalThis.onmessage = async ({data: arguments_}) => {
		try {
			if (iterator === nothing) {
				iterator = await (${function_.toString()})(...arguments_);
			}

			const output = await iterator.next();
			globalThis.postMessage({output});
		} catch (error) {
			globalThis.postMessage({error});
		}
	};
	`, "makeIterableContent");
function makeAsynchronousIterable(function_) {
  const content = makeIterableContent(function_);
  const setup = /* @__PURE__ */ __name(() => createWorker(content), "setup");
  const fn = /* @__PURE__ */ __name((...arguments_) => ({
    async *[Symbol.asyncIterator]() {
      const { worker, cleanup } = setup();
      try {
        let isFirstMessage = true;
        while (true) {
          const promise = pEvent(worker, "message", {
            rejectionEvents: ["error", "messageerror"]
          });
          worker.postMessage(isFirstMessage ? arguments_ : void 0);
          isFirstMessage = false;
          const { data: { output, error } } = await promise;
          if (error) {
            throw error;
          }
          const { value, done } = output;
          if (done) {
            break;
          }
          yield value;
        }
      } finally {
        cleanup();
      }
    }
  }), "fn");
  fn.withSignal = (signal) => (...arguments_) => ({
    async *[Symbol.asyncIterator]() {
      signal.throwIfAborted();
      const { worker, cleanup } = setup();
      const abortPromise = pEvent(signal, [], {
        rejectionEvents: ["abort"]
      });
      try {
        let isFirstMessage = true;
        while (true) {
          const promise = Promise.race([
            pEvent(worker, "message", {
              rejectionEvents: ["error", "messageerror"]
            }),
            abortPromise
          ]);
          worker.postMessage(isFirstMessage ? arguments_ : void 0);
          isFirstMessage = false;
          const { data: { output, error } } = await promise;
          if (error) {
            throw error;
          }
          const { value, done } = output;
          if (done) {
            break;
          }
          yield value;
        }
      } catch (error) {
        signal.throwIfAborted();
        throw error;
      } finally {
        abortPromise.cancel();
        cleanup();
      }
    }
  });
  return fn;
}
__name(makeAsynchronousIterable, "makeAsynchronousIterable");

// node_modules/super-regex/index.js
var context = {};
var normalizeTimeout = /* @__PURE__ */ __name((timeout) => {
  if (timeout === void 0 || Number.isNaN(timeout)) {
    return void 0;
  }
  const normalized = Math.max(1, Math.trunc(Math.abs(timeout)));
  if (!Number.isFinite(normalized)) {
    return void 0;
  }
  return normalized;
}, "normalizeTimeout");
function isMatch(regex, string, { timeout, throwOnTimeout } = {}) {
  try {
    return functionTimeout(() => structuredClone(regex).test(string), { timeout: normalizeTimeout(timeout), context })();
  } catch (error) {
    if (isTimeoutError(error) && !throwOnTimeout) {
      return false;
    }
    throw error;
  }
}
__name(isMatch, "isMatch");
var isMatchWorker = makeAsynchronous((source, flags, string) => {
  const regex = new RegExp(source, flags);
  return regex.test(string);
});
var firstMatchWorker = makeAsynchronous((source, flags, string) => {
  const regex = new RegExp(source, flags);
  const result = regex.exec(string);
  if (result === null) {
    return;
  }
  return {
    match: result[0],
    index: result.index,
    groups: result.slice(1),
    namedGroups: result.groups ?? {},
    input: result.input
  };
});
var matchesWorker = makeAsynchronousIterable(function* (source, flags, string) {
  const regex = new RegExp(source, flags);
  const matches = string.matchAll(regex);
  for (const match of matches) {
    yield {
      match: match[0],
      index: match.index,
      groups: match.slice(1),
      namedGroups: match.groups ?? {},
      input: match.input
    };
  }
});

// node_modules/is-identifier/index.js
function isIdentifier(value, { checkReserved = true } = {}) {
  if (typeof value !== "string") {
    throw new TypeError(`Expected a string, got \`${typeof value}\`.`);
  }
  if (value.length > 1e5) {
    return false;
  }
  return isMatch(identifierRegex({ checkReserved }), value, { timeout: 1e3 });
}
__name(isIdentifier, "isIdentifier");

// node_modules/ow/dist/utils/infer-label.js
var labelRegex = /^.*?\((?<label>.*?)[,)]/;
var inferLabel = /* @__PURE__ */ __name((callsites2) => {
  if (!isNode) {
    return;
  }
  const functionCallStackFrame = callsites2[1];
  if (!functionCallStackFrame) {
    return;
  }
  const fileName = functionCallStackFrame.getFileName();
  const lineNumber = functionCallStackFrame.getLineNumber();
  const columnNumber = functionCallStackFrame.getColumnNumber();
  if (fileName === null || lineNumber === null || columnNumber === null) {
    return;
  }
  let content = [];
  try {
    content = import_node_fs.default.readFileSync(fileName, "utf8").split("\n");
  } catch {
    return;
  }
  let line = content[lineNumber - 1];
  if (!line) {
    return;
  }
  line = line.slice(columnNumber - 1);
  const match = labelRegex.exec(line);
  const token = match?.groups?.["label"];
  if (!token) {
    return;
  }
  if (isIdentifier(token) || isIdentifier(token.split(".").pop() ?? "")) {
    return token;
  }
  return;
}, "inferLabel");

// node_modules/ow/dist/predicates/base-predicate.js
var testSymbol = /* @__PURE__ */ Symbol("test");
var optionalSymbol = /* @__PURE__ */ Symbol("optional");
var nullableSymbol = /* @__PURE__ */ Symbol("nullable");
var absentSymbol = /* @__PURE__ */ Symbol("absent");
var isPredicate = /* @__PURE__ */ __name((value) => Boolean(value?.[testSymbol]), "isPredicate");

// node_modules/ow/dist/utils/generate-stack.js
var generateStackTrace = /* @__PURE__ */ __name(() => {
  const stack = new RangeError("INTERNAL_OW_ERROR").stack;
  return stack;
}, "generateStackTrace");

// node_modules/ow/dist/argument-error.js
var wrapStackTrace = /* @__PURE__ */ __name((error, stack) => `${error.name}: ${error.message}
${stack}`, "wrapStackTrace");
var ArgumentError = class extends Error {
  static {
    __name(this, "ArgumentError");
  }
  validationErrors;
  constructor(message, context2, errors = /* @__PURE__ */ new Map()) {
    super(message);
    this.name = "ArgumentError";
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, context2);
    } else {
      this.stack = wrapStackTrace(this, generateStackTrace());
    }
    this.validationErrors = errors;
  }
};

// node_modules/ow/dist/utils/random-id.js
var randomId = /* @__PURE__ */ __name(() => Math.random().toString(16).slice(2), "randomId");
var random_id_default = randomId;

// node_modules/ow/dist/operators/not.js
var not = /* @__PURE__ */ __name((predicate) => {
  const originalAddValidator = predicate.addValidator;
  predicate.addValidator = (validator) => {
    const { validator: function_, message, negatedMessage } = validator;
    const placeholder = random_id_default();
    validator.message = (value, label) => negatedMessage ? negatedMessage(value, label) : message(value, placeholder).replace(/ to /, "$&not ").replace(placeholder, label);
    validator.validator = (value) => !function_(value);
    predicate[validatorSymbol].push(validator);
    predicate.addValidator = originalAddValidator;
    return predicate;
  };
  return predicate;
}, "not");

// node_modules/ow/dist/utils/generate-argument-error-message.js
var generateArgumentErrorMessage = /* @__PURE__ */ __name((errors, isAny2 = false) => {
  const message = [];
  const errorArray = [...errors.entries()];
  const anyErrorWithoutOneItemOnly = errorArray.some(([, array]) => array.size !== 1);
  if (errorArray.length === 1) {
    const [, returnedErrors] = errorArray[0];
    if (!isAny2 && returnedErrors.size === 1) {
      const [errorMessage] = returnedErrors;
      return errorMessage;
    }
    for (const entry of returnedErrors) {
      message.push(`${isAny2 ? "  - " : ""}${entry}`);
    }
    return message.join("\n");
  }
  if (!anyErrorWithoutOneItemOnly) {
    return errorArray.map(([, [item]]) => `  - ${item}`).join("\n");
  }
  for (const [key, value] of errorArray) {
    message.push(`Errors from the "${key}" predicate:`);
    for (const entry of value) {
      message.push(`  - ${entry}`);
    }
  }
  return message.join("\n");
}, "generateArgumentErrorMessage");

// node_modules/ow/dist/predicates/predicate.js
var validatorSymbol = /* @__PURE__ */ Symbol("validators");
var Predicate = class {
  static {
    __name(this, "Predicate");
  }
  [optionalSymbol];
  [nullableSymbol];
  [absentSymbol];
  type;
  context;
  options;
  constructor(type, options = {}, existingValidators) {
    this.type = type;
    this.options = options;
    this.context = {
      validators: existingValidators ? [...existingValidators] : [],
      ...this.options
    };
    if (this.options.optional === true) {
      this[optionalSymbol] = true;
    }
    if (this.options.nullable === true) {
      this[nullableSymbol] = true;
    }
    if (this.options.absent === true) {
      this[absentSymbol] = true;
    }
    if (!existingValidators) {
      const typeString = this.type.charAt(0).toLowerCase() + this.type.slice(1);
      this.context.validators.push({
        message: /* @__PURE__ */ __name((value, label) => {
          const label_ = label?.slice(this.type.length + 1);
          return `Expected ${label_ || "argument"} to be of type \`${this.type}\` but received type \`${Number.isNaN(value) ? "NaN" : distribution_default(value)}\``;
        }, "message"),
        validator: /* @__PURE__ */ __name((value) => distribution_default[typeString](value), "validator")
      });
    }
  }
  /**
  @hidden
  */
  [testSymbol](value, main, label, idLabel) {
    const errors = /* @__PURE__ */ new Map();
    for (const { validator, message } of this.context.validators) {
      if (this.options.optional === true && value === void 0 || this.options.nullable === true && value === null) {
        continue;
      }
      let result;
      try {
        result = validator(value);
      } catch (error) {
        result = error;
      }
      if (result === true) {
        continue;
      }
      const label2 = distribution_default.function(label) ? label() : label;
      const labelWithTick = label2 && idLabel ? `\`${label2}\`` : label2;
      const label_ = labelWithTick ? `${this.type} ${labelWithTick}` : this.type;
      const mapKey = label2 || this.type;
      const currentErrors = errors.get(mapKey);
      const errorMessage = message(value, label_, result);
      if (currentErrors) {
        currentErrors.add(errorMessage);
      } else {
        errors.set(mapKey, /* @__PURE__ */ new Set([errorMessage]));
      }
    }
    if (errors.size > 0) {
      const message = generateArgumentErrorMessage(errors);
      throw new ArgumentError(message, main, errors);
    }
  }
  /**
  @hidden
  */
  get [validatorSymbol]() {
    return this.context.validators;
  }
  /**
  Invert the following validators.
  */
  get not() {
    return not(this);
  }
  /**
      Test if the value matches a custom validation function. The validation function should return an object containing a `validator` and `message`. If the `validator` is `false`, the validation fails and the `message` will be used as error message. If the `message` is a function, the function is invoked with the `label` as argument to let you further customize the error message.
  
      @param customValidator - Custom validation function.
      */
  validate(customValidator) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, error) => typeof error === "string" ? `(${label}) ${error}` : error(label), "message"),
      validator(value) {
        const { message, validator } = customValidator(value);
        if (validator) {
          return true;
        }
        return message;
      }
    });
  }
  /**
      Test if the value matches a custom validation function. The validation function should return `true` if the value passes the function. If the function either returns `false` or a string, the function fails and the string will be used as error message.
  
      @param validator - Validation function.
      */
  is(validator) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label, error) => error ? `(${label}) ${String(error)}` : `Expected ${label} \`${String(value)}\` to pass custom validation function`, "message"),
      validator
    });
  }
  /**
      Use a custom validation function that throws an error when the validation fails. This is useful for reusing existing validators or composing complex validations.
  
      @param customValidator - Custom validation function that throws an error if the value is invalid.
  
      @example
      ```
      import ow from 'ow';
  
      interface User {
          name: string;
          age: number;
      }
  
      const validateUser = (user: User) => {
          ow(user.name, 'User.name', ow.string.nonEmpty);
          ow(user.age, 'User.age', ow.number.integer.positive);
      };
  
      ow([{name: 'Alice', age: 30}], ow.array.ofType(ow.object.custom(validateUser)));
      ```
  
      @example
      This is particularly useful when you have existing validation functions and want to compose them:
  
      ```
      import ow from 'ow';
  
      interface Animal {
          type: string;
          weight: number;
      }
  
      const validateAnimal = (animal: Animal) => {
          ow(animal.type, 'Animal.type', ow.string.oneOf(['dog', 'cat', 'elephant']));
          ow(animal.weight, 'Animal.weight', ow.number.finite.positive);
      };
  
      const animals: Animal[] = [
          {type: 'dog', weight: 5},
          {type: 'cat', weight: Number.POSITIVE_INFINITY}
      ];
  
      ow(animals, ow.array.ofType(ow.object.custom(validateAnimal)));
      //=> ArgumentError: (array) (object) Expected number `Animal.weight` to be finite, got Infinity
      ```
      */
  custom(customValidator) {
    return this.is((value) => {
      try {
        customValidator(value);
        return true;
      } catch (error) {
        if (error instanceof Error) {
          return error.message;
        }
        return String(error);
      }
    });
  }
  /**
      Provide a new error message to be thrown when the validation fails.
  
      @param newMessage - Either a string containing the new message or a function returning the new message.
  
      @example
      ```
      ow('🌈', 'unicorn', ow.string.equals('🦄').message('Expected unicorn, got rainbow'));
      //=> ArgumentError: Expected unicorn, got rainbow
      ```
  
      @example
      ```
      ow('🌈', ow.string.minLength(5).message((value, label) => `Expected ${label}, to have a minimum length of 5, got \`${value}\``));
      //=> ArgumentError: Expected string, to be have a minimum length of 5, got `🌈`
      ```
      */
  message(newMessage) {
    const validators = [...this.context.validators];
    const lastValidator = validators.at(-1);
    if (lastValidator) {
      validators[validators.length - 1] = {
        ...lastValidator,
        message: /* @__PURE__ */ __name((value, label) => typeof newMessage === "function" ? newMessage(value, label) : newMessage, "message")
      };
    }
    return this.withValidators(validators);
  }
  /**
      Register a new validator.
  
      @param validator - Validator to register.
      */
  addValidator(validator) {
    const validators = [...this.context.validators, validator];
    return this.withValidators(validators);
  }
  /**
  @hidden
  Create a new instance with the given validators
  */
  withValidators(validators) {
    const Constructor = this.constructor;
    const instance = new Constructor(this.options, validators);
    return instance;
  }
};

// node_modules/ow/dist/predicates/string.js
var StringPredicate = class extends Predicate {
  static {
    __name(this, "StringPredicate");
  }
  /**
  @hidden
  */
  constructor(options, validators) {
    super("string", options, validators);
  }
  /**
      Test a string to have a specific length.
  
      @param length - The length of the string.
      */
  length(length) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have length \`${length}\`, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.length === length, "validator")
    });
  }
  /**
      Test a string to have a minimum length.
  
      @param length - The minimum length of the string.
      */
  minLength(length) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum length of \`${length}\`, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.length >= length, "validator"),
      negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum length of \`${length - 1}\`, got \`${value}\``, "negatedMessage")
    });
  }
  /**
      Test a string to have a maximum length.
  
      @param length - The maximum length of the string.
      */
  maxLength(length) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum length of \`${length}\`, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.length <= length, "validator"),
      negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum length of \`${length + 1}\`, got \`${value}\``, "negatedMessage")
    });
  }
  /**
      Test a string against a regular expression.
  
      @param regex - The regular expression to match the value with.
      */
  matches(regex) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to match \`${regex}\`, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => regex.test(value), "validator")
    });
  }
  /**
      Test a string to start with a specific value.
  
      @param searchString - The value that should be the start of the string.
      */
  startsWith(searchString) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to start with \`${searchString}\`, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.startsWith(searchString), "validator")
    });
  }
  /**
      Test a string to end with a specific value.
  
      @param searchString - The value that should be the end of the string.
      */
  endsWith(searchString) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to end with \`${searchString}\`, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.endsWith(searchString), "validator")
    });
  }
  /**
      Test a string to include a specific value.
  
      @param searchString - The value that should be included in the string.
      */
  includes(searchString) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to include \`${searchString}\`, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.includes(searchString), "validator")
    });
  }
  /**
      Test if the string is an element of the provided list.
  
      @param list - List of possible values.
      */
  oneOf(list) {
    return this.addValidator({
      message(value, label) {
        let printedList = JSON.stringify(list);
        if (list.length > 10) {
          const overflow = list.length - 10;
          printedList = JSON.stringify(list.slice(0, 10)).replace(/]$/, `,\u2026+${overflow} more]`);
        }
        return `Expected ${label} to be one of \`${printedList}\`, got \`${value}\``;
      },
      validator: /* @__PURE__ */ __name((value) => list.includes(value), "validator")
    });
  }
  /**
  Test a string to be empty.
  */
  get empty() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be empty, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value === "", "validator")
    });
  }
  /**
  Test a string to contain at least 1 non-whitespace character.
  */
  get nonBlank() {
    return this.addValidator({
      message(value, label) {
        const madeVisible = value.replaceAll(" ", "\xB7").replaceAll("\f", String.raw`\f`).replaceAll("\n", String.raw`\n`).replaceAll("\r", String.raw`\r`).replaceAll("	", String.raw`\t`).replaceAll("\v", String.raw`\v`);
        return `Expected ${label} to not be only whitespace, got \`${madeVisible}\``;
      },
      validator: /* @__PURE__ */ __name((value) => value.trim() !== "", "validator")
    });
  }
  /**
  Test a string to be not empty.
  */
  get nonEmpty() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to not be empty`, "message"),
      validator: /* @__PURE__ */ __name((value) => value !== "", "validator")
    });
  }
  /**
      Test a string to be equal to a specified string.
  
      @param expected - Expected value to match.
      */
  equals(expected) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be equal to \`${expected}\`, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value === expected, "validator")
    });
  }
  /**
  Test a string to be alphanumeric.
  */
  get alphanumeric() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be alphanumeric, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => /^[a-z\d]+$/i.test(value), "validator")
    });
  }
  /**
  Test a string to be alphabetical.
  */
  get alphabetical() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be alphabetical, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => /^[a-z]+$/gi.test(value), "validator")
    });
  }
  /**
  Test a string to be numeric.
  */
  get numeric() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be numeric, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => /^[+-]?\d+$/i.test(value), "validator")
    });
  }
  /**
  Test a string to be a valid date.
  */
  get date() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be a date, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => distribution_default.validDate(new Date(value)), "validator")
    });
  }
  /**
  Test a non-empty string to be lowercase. Matching both alphabetical & numbers.
  */
  get lowercase() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be lowercase, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.trim() !== "" && value === value.toLowerCase(), "validator")
    });
  }
  /**
  Test a non-empty string to be uppercase. Matching both alphabetical & numbers.
  */
  get uppercase() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be uppercase, got \`${value}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.trim() !== "" && value === value.toUpperCase(), "validator")
    });
  }
  /**
  Test a string to be a valid URL.
  */
  get url() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be a URL, got \`${value}\``, "message"),
      validator: distribution_default.urlString
    });
  }
  /**
      Test a string to be a valid email address.
  
      The validation is based on a practical subset of RFC 5322 that works for real-world email addresses.
      This implementation balances strictness with usability and performance.
  
      @example
      ```
      import ow from 'ow';
  
      ow('foo@example.com', ow.string.email);
      //=> passes
  
      ow('invalid.email', ow.string.email);
      //=> ArgumentError: Expected string to be an email address, got `invalid.email`
      ```
      */
  get email() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be an email address, got \`${value}\``, "message"),
      validator(value) {
        if (value.length > 320) {
          return false;
        }
        const atIndex = value.lastIndexOf("@");
        if (atIndex === -1) {
          return false;
        }
        const localPart = value.slice(0, atIndex);
        const domainPart = value.slice(atIndex + 1);
        if (localPart.length === 0 || localPart.length > 64) {
          return false;
        }
        if (domainPart.length === 0 || domainPart.length > 255) {
          return false;
        }
        const localPartRegex = /^(?:[\w!#$%&*+/=?^`{|}~-]+(?:\.[\w!#$%&*+/=?^`{|}~-]+)*|"[ !\u0023-\u005B\u005D-\u007E]+")$/;
        if (!localPartRegex.test(localPart)) {
          return false;
        }
        const ipv4Regex = /^\[(?:(?:25[0-5]|2[0-4]\d|[01]?\d{1,2})\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d{1,2})]$/;
        if (ipv4Regex.test(domainPart)) {
          return true;
        }
        const ipv6Regex = /^\[ipv6:[\da-f:.]+]$/i;
        if (ipv6Regex.test(domainPart)) {
          return true;
        }
        const domainRegex = /^(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,}$/i;
        return domainRegex.test(domainPart);
      }
    });
  }
};

// node_modules/ow/dist/predicates/number.js
var NumberPredicate = class extends Predicate {
  static {
    __name(this, "NumberPredicate");
  }
  /**
  @hidden
  */
  constructor(options, validators) {
    super("number", options, validators);
  }
  /**
      Test a number to be in a specified range.
  
      @param start - Start of the range.
      @param end - End of the range.
      */
  inRange(start, end) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be in range [${start}..${end}], got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => distribution_default.inRange(value, [start, end]), "validator")
    });
  }
  /**
      Test a number to be greater than the provided value.
  
      @param number - Minimum value.
      */
  greaterThan(number) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be greater than ${number}, got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => value > number, "validator")
    });
  }
  /**
      Test a number to be greater than or equal to the provided value.
  
      @param number - Minimum value.
      */
  greaterThanOrEqual(number) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be greater than or equal to ${number}, got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => value >= number, "validator")
    });
  }
  /**
      Test a number to be less than the provided value.
  
      @param number - Maximum value.
      */
  lessThan(number) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be less than ${number}, got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => value < number, "validator")
    });
  }
  /**
      Test a number to be less than or equal to the provided value.
  
      @param number - Minimum value.
      */
  lessThanOrEqual(number) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be less than or equal to ${number}, got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => value <= number, "validator")
    });
  }
  /**
      Test a number to be equal to a specified number.
  
      @param expected - Expected value to match.
      */
  equal(expected) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be equal to ${expected}, got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => value === expected, "validator")
    });
  }
  /**
      Test if a number is an element of the provided list.
  
      @param list - List of possible values.
      */
  oneOf(list) {
    return this.addValidator({
      message(value, label) {
        let printedList = JSON.stringify(list);
        if (list.length > 10) {
          const overflow = list.length - 10;
          printedList = JSON.stringify(list.slice(0, 10)).replace(/]$/, `,\u2026+${overflow} more]`);
        }
        return `Expected ${label} to be one of \`${printedList}\`, got ${value}`;
      },
      validator: /* @__PURE__ */ __name((value) => list.includes(value), "validator")
    });
  }
  /**
  Test a number to be an integer.
  */
  get integer() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be an integer, got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => distribution_default.integer(value), "validator")
    });
  }
  /**
  Test a number to be finite.
  */
  get finite() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be finite, got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => !distribution_default.infinite(value), "validator")
    });
  }
  /**
  Test a number to be infinite.
  */
  get infinite() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be infinite, got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => distribution_default.infinite(value), "validator")
    });
  }
  /**
  Test a number to be positive.
  */
  get positive() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be positive, got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => value > 0, "validator")
    });
  }
  /**
  Test a number to be negative.
  */
  get negative() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be negative, got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => value < 0, "validator")
    });
  }
  /**
  Test a number to be an integer or infinite.
  */
  get integerOrInfinite() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be an integer or infinite, got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => distribution_default.integer(value) || distribution_default.infinite(value), "validator")
    });
  }
  /**
  Test a number to be in a valid range for a 8-bit unsigned integer.
  */
  get uint8() {
    return this.integer.inRange(0, 255);
  }
  /**
  Test a number to be in a valid range for a 16-bit unsigned integer.
  */
  get uint16() {
    return this.integer.inRange(0, 65535);
  }
  /**
  Test a number to be in a valid range for a 32-bit unsigned integer.
  */
  get uint32() {
    return this.integer.inRange(0, 4294967295);
  }
  /**
  Test a number to be in a valid range for a 8-bit signed integer.
  */
  get int8() {
    return this.integer.inRange(-128, 127);
  }
  /**
  Test a number to be in a valid range for a 16-bit signed integer.
  */
  get int16() {
    return this.integer.inRange(-32768, 32767);
  }
  /**
  Test a number to be in a valid range for a 32-bit signed integer.
  */
  get int32() {
    return this.integer.inRange(-2147483648, 2147483647);
  }
};

// node_modules/ow/dist/predicates/bigint.js
var BigIntPredicate = class extends Predicate {
  static {
    __name(this, "BigIntPredicate");
  }
  /**
  @hidden
  */
  constructor(options, validators) {
    super("bigint", options, validators);
  }
};

// node_modules/ow/dist/predicates/boolean.js
var BooleanPredicate = class extends Predicate {
  static {
    __name(this, "BooleanPredicate");
  }
  /**
  @hidden
  */
  constructor(options, validators) {
    super("boolean", options, validators);
  }
  /**
  Test a boolean to be true.
  */
  get true() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be true, got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => value, "validator")
    });
  }
  /**
  Test a boolean to be false.
  */
  get false() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be false, got ${value}`, "message"),
      validator: /* @__PURE__ */ __name((value) => !value, "validator")
    });
  }
};

// node_modules/fast-equals/dist/es/index.mjs
var { getOwnPropertyNames, getOwnPropertySymbols } = Object;
var { hasOwnProperty } = Object.prototype;
function combineComparators(comparatorA, comparatorB) {
  return /* @__PURE__ */ __name(function isEqual(a2, b, state) {
    return comparatorA(a2, b, state) && comparatorB(a2, b, state);
  }, "isEqual");
}
__name(combineComparators, "combineComparators");
function createIsCircular(areItemsEqual) {
  return /* @__PURE__ */ __name(function isCircular(a2, b, state) {
    if (!a2 || !b || typeof a2 !== "object" || typeof b !== "object") {
      return areItemsEqual(a2, b, state);
    }
    const { cache } = state;
    const cachedA = cache.get(a2);
    const cachedB = cache.get(b);
    if (cachedA && cachedB) {
      return cachedA === b && cachedB === a2;
    }
    cache.set(a2, b);
    cache.set(b, a2);
    const result = areItemsEqual(a2, b, state);
    if (cachedA) {
      cache.set(a2, cachedA);
    } else {
      cache.delete(a2);
    }
    if (cachedB) {
      cache.set(b, cachedB);
    } else {
      cache.delete(b);
    }
    return result;
  }, "isCircular");
}
__name(createIsCircular, "createIsCircular");
function getShortTag(value) {
  return value != null ? value[Symbol.toStringTag] : void 0;
}
__name(getShortTag, "getShortTag");
function getStrictProperties(object) {
  return getOwnPropertyNames(object).concat(getOwnPropertySymbols(object));
}
__name(getStrictProperties, "getStrictProperties");
var hasOwn = (
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  Object.hasOwn || ((object, property) => hasOwnProperty.call(object, property))
);
function sameValueZeroEqual(a2, b) {
  return a2 === b || !a2 && !b && a2 !== a2 && b !== b;
}
__name(sameValueZeroEqual, "sameValueZeroEqual");
var PREACT_VNODE = "__v";
var PREACT_OWNER = "__o";
var REACT_OWNER = "_owner";
var MAX_SCANNED_PROPERTIES = 64;
var { getOwnPropertyDescriptor, keys } = Object;
var { propertyIsEnumerable } = Object.prototype;
var getTypedArrayTag = getOwnPropertyDescriptor(Object.getPrototypeOf(Int8Array.prototype), Symbol.toStringTag).get;
function areArrayBuffersEqual(a2, b) {
  return a2.byteLength === b.byteLength && areTypedArraysEqual(new Uint8Array(a2), new Uint8Array(b));
}
__name(areArrayBuffersEqual, "areArrayBuffersEqual");
function areArraysEqual(a2, b, state) {
  let index = a2.length;
  if (b.length !== index) {
    return false;
  }
  while (index-- > 0) {
    if (!state.equals(a2[index], b[index], index, index, a2, b, state)) {
      return false;
    }
  }
  return true;
}
__name(areArraysEqual, "areArraysEqual");
function areDataViewsEqual(a2, b) {
  return a2.byteLength === b.byteLength && areTypedArraysEqual(new Uint8Array(a2.buffer, a2.byteOffset, a2.byteLength), new Uint8Array(b.buffer, b.byteOffset, b.byteLength));
}
__name(areDataViewsEqual, "areDataViewsEqual");
function areDatesEqual(a2, b) {
  return sameValueZeroEqual(a2.getTime(), b.getTime());
}
__name(areDatesEqual, "areDatesEqual");
function areErrorsEqual(a2, b, state) {
  if (a2.name !== b.name || a2.message !== b.message || a2.stack !== b.stack) {
    return false;
  }
  const causeA = a2.cause;
  const causeB = b.cause;
  if (causeA !== causeB && !state.equals(causeA, causeB, "cause", "cause", a2, b, state)) {
    return false;
  }
  const errorsA = a2.errors;
  const errorsB = b.errors;
  if (errorsA !== errorsB && !state.equals(errorsA, errorsB, "errors", "errors", a2, b, state)) {
    return false;
  }
  const propertiesA = keys(a2);
  const propertiesB = keys(b);
  let index = propertiesA.length;
  if (!index && !propertiesB.length) {
    return true;
  }
  let compared = 0;
  let property;
  while (index-- > 0) {
    property = propertiesA[index];
    if (property === "cause" || property === "errors") {
      continue;
    }
    if (property !== propertiesB[index] && !propertyIsEnumerable.call(b, property) || !state.equals(a2[property], b[property], property, property, a2, b, state)) {
      return false;
    }
    ++compared;
  }
  const remaining = propertiesB.length - compared;
  return !remaining || remaining === (propertyIsEnumerable.call(b, "cause") ? 1 : 0) + (propertyIsEnumerable.call(b, "errors") ? 1 : 0);
}
__name(areErrorsEqual, "areErrorsEqual");
function areFunctionsEqual(a2, b) {
  return a2 === b;
}
__name(areFunctionsEqual, "areFunctionsEqual");
function areErrorsEqualStrict(a2, b, state) {
  return a2.name === b.name && a2.message === b.message && a2.stack === b.stack && areObjectsEqualStrict(a2, b, state);
}
__name(areErrorsEqualStrict, "areErrorsEqualStrict");
function areMapsEqual(a2, b, state) {
  const size = a2.size;
  if (size !== b.size) {
    return false;
  }
  if (!size) {
    return true;
  }
  const matchedIndices = new Array(size);
  const aIterable = a2.entries();
  let aResult;
  let bResult;
  let index = 0;
  while (aResult = aIterable.next()) {
    if (aResult.done) {
      break;
    }
    const bIterable = b.entries();
    let hasMatch = false;
    let matchIndex = 0;
    while (bResult = bIterable.next()) {
      if (bResult.done) {
        break;
      }
      if (matchedIndices[matchIndex]) {
        matchIndex++;
        continue;
      }
      const aEntry = aResult.value;
      const bEntry = bResult.value;
      if (state.equals(aEntry[0], bEntry[0], index, matchIndex, a2, b, state) && state.equals(aEntry[1], bEntry[1], aEntry[0], bEntry[0], a2, b, state)) {
        hasMatch = matchedIndices[matchIndex] = true;
        break;
      }
      matchIndex++;
    }
    if (!hasMatch) {
      return false;
    }
    index++;
  }
  return true;
}
__name(areMapsEqual, "areMapsEqual");
var areNumbersEqual = sameValueZeroEqual;
function areObjectsEqual(a2, b, state) {
  const properties = keys(a2);
  const propertiesB = keys(b);
  let index = properties.length;
  if (propertiesB.length !== index) {
    return false;
  }
  const isScannable = index <= MAX_SCANNED_PROPERTIES;
  let property;
  while (index-- > 0) {
    property = properties[index];
    if (property !== propertiesB[index] && !(isScannable ? propertiesB.includes(property) : propertyIsEnumerable.call(b, property)) || !isReactProperty(a2, b, property) && !state.equals(a2[property], b[property], property, property, a2, b, state)) {
      return false;
    }
  }
  return true;
}
__name(areObjectsEqual, "areObjectsEqual");
function areObjectsEqualStrict(a2, b, state) {
  const properties = getStrictProperties(a2);
  let index = properties.length;
  if (getStrictProperties(b).length !== index) {
    return false;
  }
  let property;
  let descriptorA;
  let descriptorB;
  while (index-- > 0) {
    property = properties[index];
    if (!isReactProperty(a2, b, property) && (!hasOwn(b, property) || !state.equals(a2[property], b[property], property, property, a2, b, state))) {
      return false;
    }
    descriptorA = getOwnPropertyDescriptor(a2, property);
    descriptorB = getOwnPropertyDescriptor(b, property);
    if ((descriptorA || descriptorB) && (!descriptorA || !descriptorB || descriptorA.configurable !== descriptorB.configurable || descriptorA.enumerable !== descriptorB.enumerable || descriptorA.writable !== descriptorB.writable)) {
      return false;
    }
  }
  return true;
}
__name(areObjectsEqualStrict, "areObjectsEqualStrict");
function arePrimitiveWrappersEqual(a2, b) {
  return sameValueZeroEqual(a2.valueOf(), b.valueOf());
}
__name(arePrimitiveWrappersEqual, "arePrimitiveWrappersEqual");
function areRegExpsEqual(a2, b) {
  return a2.source === b.source && a2.flags === b.flags;
}
__name(areRegExpsEqual, "areRegExpsEqual");
function areSetsEqual(a2, b, state) {
  const size = a2.size;
  if (size !== b.size) {
    return false;
  }
  if (!size) {
    return true;
  }
  const matchedIndices = new Array(size);
  const aIterable = a2.values();
  let aResult;
  let bResult;
  while (aResult = aIterable.next()) {
    if (aResult.done) {
      break;
    }
    const bIterable = b.values();
    let hasMatch = false;
    let matchIndex = 0;
    while (bResult = bIterable.next()) {
      if (bResult.done) {
        break;
      }
      if (!matchedIndices[matchIndex] && state.equals(aResult.value, bResult.value, aResult.value, bResult.value, a2, b, state)) {
        hasMatch = matchedIndices[matchIndex] = true;
        break;
      }
      matchIndex++;
    }
    if (!hasMatch) {
      return false;
    }
  }
  return true;
}
__name(areSetsEqual, "areSetsEqual");
function areTypedArraysEqual(a2, b) {
  let index = a2.length;
  if (b.length !== index) {
    return false;
  }
  const tag = getTypedArrayTag.call(a2);
  if (tag === "Float64Array" || tag === "Float32Array" || tag === "Float16Array") {
    while (index-- > 0) {
      if (a2[index] !== b[index] && (a2[index] === a2[index] || b[index] === b[index])) {
        return false;
      }
    }
    return true;
  }
  while (index-- > 0) {
    if (a2[index] !== b[index]) {
      return false;
    }
  }
  return true;
}
__name(areTypedArraysEqual, "areTypedArraysEqual");
function areUrlsEqual(a2, b) {
  const hrefA = a2.href;
  const hrefB = b.href;
  if (hrefA === hrefB) {
    return true;
  }
  const length = hrefA.length;
  if (length !== hrefB.length) {
    return false;
  }
  const start = hrefA.indexOf("?");
  if (start === -1 || start !== hrefB.indexOf("?") || hrefA.slice(0, start) !== hrefB.slice(0, start)) {
    return false;
  }
  let end = hrefA.indexOf("#");
  if (end === -1) {
    if (hrefB.includes("#", start)) {
      return false;
    }
    end = length;
  } else if (end < start || hrefB.indexOf("#", start) !== end || hrefA.slice(end) !== hrefB.slice(end)) {
    return false;
  }
  const queryA = hrefA.slice(start + 1, end);
  return queryA.includes("&") && areSortedPairsEqual(queryA, hrefB.slice(start + 1, end));
}
__name(areUrlsEqual, "areUrlsEqual");
function areSortedPairsEqual(serializedA, serializedB) {
  const pairsA = serializedA.split("&");
  const pairsB = serializedB.split("&");
  const length = pairsA.length;
  if (length !== pairsB.length) {
    return false;
  }
  pairsA.sort();
  pairsB.sort();
  for (let index = 0; index < length; ++index) {
    if (pairsA[index] !== pairsB[index]) {
      return false;
    }
  }
  return true;
}
__name(areSortedPairsEqual, "areSortedPairsEqual");
function isReactProperty(a2, b, property) {
  return (property === REACT_OWNER || property === PREACT_OWNER || property === PREACT_VNODE) && !!(a2.$$typeof || b.$$typeof);
}
__name(isReactProperty, "isReactProperty");
var ARRAY_BUFFER_TAG = "[object ArrayBuffer]";
var ARGUMENTS_TAG = "[object Arguments]";
var BOOLEAN_TAG = "[object Boolean]";
var DATA_VIEW_TAG = "[object DataView]";
var DATE_TAG = "[object Date]";
var ERROR_TAG = "[object Error]";
var MAP_TAG = "[object Map]";
var NUMBER_TAG = "[object Number]";
var OBJECT_TAG = "[object Object]";
var REG_EXP_TAG = "[object RegExp]";
var SET_TAG = "[object Set]";
var STRING_TAG = "[object String]";
var SYMBOL_TAG = "[object Symbol]";
var TYPED_ARRAY_TAGS = {
  "[object Int8Array]": true,
  "[object Uint8Array]": true,
  "[object Uint8ClampedArray]": true,
  "[object Int16Array]": true,
  "[object Uint16Array]": true,
  "[object Int32Array]": true,
  "[object Uint32Array]": true,
  "[object Float16Array]": true,
  "[object Float32Array]": true,
  "[object Float64Array]": true,
  "[object BigInt64Array]": true,
  "[object BigUint64Array]": true
};
var URL_TAG = "[object URL]";
var toString2 = Object.prototype.toString;
function createEqualityComparator({ areArrayBuffersEqual: areArrayBuffersEqual2, areArraysEqual: areArraysEqual2, areDataViewsEqual: areDataViewsEqual2, areDatesEqual: areDatesEqual2, areErrorsEqual: areErrorsEqual2, areFunctionsEqual: areFunctionsEqual2, areMapsEqual: areMapsEqual2, areNumbersEqual: areNumbersEqual2, areObjectsEqual: areObjectsEqual2, arePrimitiveWrappersEqual: arePrimitiveWrappersEqual2, areRegExpsEqual: areRegExpsEqual2, areSetsEqual: areSetsEqual2, areTypedArraysEqual: areTypedArraysEqual2, areUrlsEqual: areUrlsEqual2, unknownTagComparators }) {
  return /* @__PURE__ */ __name(function comparator(a2, b, state) {
    if (a2 === b) {
      return true;
    }
    if (a2 == null || b == null) {
      return false;
    }
    const type = typeof a2;
    if (type !== typeof b) {
      return false;
    }
    if (type !== "object") {
      if (type === "number") {
        return areNumbersEqual2(a2, b, state);
      }
      if (type === "function") {
        return areFunctionsEqual2(a2, b, state);
      }
      return false;
    }
    const constructor = a2.constructor;
    if (constructor !== b.constructor) {
      return false;
    }
    if (constructor === Object) {
      return areObjectsEqual2(a2, b, state);
    }
    if (Array.isArray(a2)) {
      return areArraysEqual2(a2, b, state);
    }
    if (constructor === Date) {
      return areDatesEqual2(a2, b, state);
    }
    if (constructor === RegExp) {
      return areRegExpsEqual2(a2, b, state);
    }
    if (constructor === Map) {
      return areMapsEqual2(a2, b, state);
    }
    if (constructor === Set) {
      return areSetsEqual2(a2, b, state);
    }
    if (constructor == null) {
      return areObjectsEqual2(a2, b, state);
    }
    const tag = toString2.call(a2);
    if (tag === DATE_TAG) {
      return areDatesEqual2(a2, b, state);
    }
    if (tag === REG_EXP_TAG) {
      return areRegExpsEqual2(a2, b, state);
    }
    if (tag === MAP_TAG) {
      return areMapsEqual2(a2, b, state);
    }
    if (tag === SET_TAG) {
      return areSetsEqual2(a2, b, state);
    }
    if (tag === OBJECT_TAG) {
      return typeof a2.then !== "function" && typeof b.then !== "function" && areObjectsEqual2(a2, b, state);
    }
    if (tag === URL_TAG) {
      return areUrlsEqual2(a2, b, state);
    }
    if (tag === ERROR_TAG) {
      return areErrorsEqual2(a2, b, state);
    }
    if (tag === ARGUMENTS_TAG) {
      return areObjectsEqual2(a2, b, state);
    }
    if (TYPED_ARRAY_TAGS[tag]) {
      return areTypedArraysEqual2(a2, b, state);
    }
    if (tag === ARRAY_BUFFER_TAG) {
      return areArrayBuffersEqual2(a2, b, state);
    }
    if (tag === DATA_VIEW_TAG) {
      return areDataViewsEqual2(a2, b, state);
    }
    if (tag === BOOLEAN_TAG || tag === NUMBER_TAG || tag === STRING_TAG || tag === SYMBOL_TAG) {
      return arePrimitiveWrappersEqual2(a2, b, state);
    }
    if (unknownTagComparators) {
      let unknownTagComparator = unknownTagComparators[tag];
      if (!unknownTagComparator) {
        const shortTag = getShortTag(a2);
        if (shortTag) {
          unknownTagComparator = unknownTagComparators[shortTag];
        }
      }
      if (unknownTagComparator) {
        return unknownTagComparator(a2, b, state);
      }
    }
    return false;
  }, "comparator");
}
__name(createEqualityComparator, "createEqualityComparator");
function createEqualityComparatorConfig({ circular, createCustomConfig, strict }) {
  let config = {
    areArrayBuffersEqual,
    areArraysEqual: strict ? areObjectsEqualStrict : areArraysEqual,
    areDataViewsEqual,
    areDatesEqual,
    // `name` / `message` / `stack` / `cause` / `errors` are not enumerable (unless assigned), which is why
    // errors need a comparator of their own rather than being treated as plain objects. Each variant also
    // compares the own properties that `Error` subclasses routinely carry (`status`, `code`, ...):
    // enumerable ones in loose mode, and all of them (via `areObjectsEqualStrict`) in strict mode.
    areErrorsEqual: strict ? areErrorsEqualStrict : areErrorsEqual,
    areFunctionsEqual,
    areMapsEqual: strict ? combineComparators(areMapsEqual, areObjectsEqualStrict) : areMapsEqual,
    areNumbersEqual,
    areObjectsEqual: strict ? areObjectsEqualStrict : areObjectsEqual,
    arePrimitiveWrappersEqual,
    areRegExpsEqual,
    areSetsEqual: strict ? combineComparators(areSetsEqual, areObjectsEqualStrict) : areSetsEqual,
    areTypedArraysEqual: strict ? combineComparators(areTypedArraysEqual, areObjectsEqualStrict) : areTypedArraysEqual,
    areUrlsEqual,
    unknownTagComparators: void 0
  };
  if (createCustomConfig) {
    config = Object.assign({}, config, createCustomConfig(config));
  }
  if (circular) {
    const areArraysEqual2 = createIsCircular(config.areArraysEqual);
    const areErrorsEqual2 = createIsCircular(config.areErrorsEqual);
    const areMapsEqual2 = createIsCircular(config.areMapsEqual);
    const areObjectsEqual2 = createIsCircular(config.areObjectsEqual);
    const areSetsEqual2 = createIsCircular(config.areSetsEqual);
    const areTypedArraysEqual2 = strict ? createIsCircular(config.areTypedArraysEqual) : config.areTypedArraysEqual;
    config = Object.assign({}, config, {
      areArraysEqual: areArraysEqual2,
      areErrorsEqual: areErrorsEqual2,
      areMapsEqual: areMapsEqual2,
      areObjectsEqual: areObjectsEqual2,
      areSetsEqual: areSetsEqual2,
      areTypedArraysEqual: areTypedArraysEqual2
    });
  }
  return config;
}
__name(createEqualityComparatorConfig, "createEqualityComparatorConfig");
function createInternalEqualityComparator(compare) {
  return function(a2, b, _indexOrKeyA, _indexOrKeyB, _parentA, _parentB, state) {
    return compare(a2, b, state);
  };
}
__name(createInternalEqualityComparator, "createInternalEqualityComparator");
function createIsEqual({ circular, comparator, createState, equals, strict }) {
  if (createState) {
    return /* @__PURE__ */ __name(function isEqual(a2, b) {
      const { cache = circular ? /* @__PURE__ */ new WeakMap() : void 0, meta } = createState();
      return comparator(a2, b, {
        cache,
        equals,
        meta,
        strict
      });
    }, "isEqual");
  }
  if (circular) {
    return /* @__PURE__ */ __name(function isEqual(a2, b) {
      return comparator(a2, b, {
        cache: /* @__PURE__ */ new WeakMap(),
        equals,
        meta: void 0,
        strict
      });
    }, "isEqual");
  }
  const state = {
    cache: void 0,
    equals,
    meta: void 0,
    strict
  };
  return /* @__PURE__ */ __name(function isEqual(a2, b) {
    return comparator(a2, b, state);
  }, "isEqual");
}
__name(createIsEqual, "createIsEqual");
var deepEqual = createCustomEqual();
var strictDeepEqual = createCustomEqual({ strict: true });
var circularDeepEqual = createCustomEqual({ circular: true });
var strictCircularDeepEqual = createCustomEqual({
  circular: true,
  strict: true
});
var shallowEqual = createCustomEqual({
  createInternalComparator: /* @__PURE__ */ __name(() => sameValueZeroEqual, "createInternalComparator")
});
var strictShallowEqual = createCustomEqual({
  strict: true,
  createInternalComparator: /* @__PURE__ */ __name(() => sameValueZeroEqual, "createInternalComparator")
});
var circularShallowEqual = createCustomEqual({
  circular: true,
  createInternalComparator: /* @__PURE__ */ __name(() => sameValueZeroEqual, "createInternalComparator")
});
var strictCircularShallowEqual = createCustomEqual({
  circular: true,
  createInternalComparator: /* @__PURE__ */ __name(() => sameValueZeroEqual, "createInternalComparator"),
  strict: true
});
function createCustomEqual(options = {}) {
  const { circular = false, createInternalComparator: createCustomInternalComparator, createState, strict = false } = options;
  const config = createEqualityComparatorConfig(options);
  const comparator = createEqualityComparator(config);
  const equals = createCustomInternalComparator ? createCustomInternalComparator(comparator) : createInternalEqualityComparator(comparator);
  return createIsEqual({ circular, comparator, createState, equals, strict });
}
__name(createCustomEqual, "createCustomEqual");

// node_modules/ow/dist/test.js
function test(value, label, predicate, idLabel = true) {
  predicate[testSymbol](value, test, label, idLabel);
}
__name(test, "test");

// node_modules/ow/dist/utils/match-shape.js
function partial(object, shape, parent) {
  try {
    for (const key of Object.keys(shape)) {
      const label = parent ? `${parent}.${key}` : key;
      const shapeValue = shape[key];
      if (isPredicate(shapeValue)) {
        const predicate = shapeValue;
        if (predicate[absentSymbol] && !(key in object)) {
          continue;
        }
        if (predicate[optionalSymbol] && !(key in object)) {
          continue;
        }
        test(object[key], label, predicate);
      } else if (distribution_default.plainObject(shapeValue)) {
        if (!(key in object)) {
          continue;
        }
        const result = partial(object[key], shapeValue, label);
        if (result !== true) {
          return result;
        }
      }
    }
    return true;
  } catch (error) {
    return error.message;
  }
}
__name(partial, "partial");
function exact(object, shape, parent, isArray2) {
  try {
    const objectKeys = new Set(Object.keys(object));
    for (const key of Object.keys(shape)) {
      objectKeys.delete(key);
      const label = parent ? `${parent}.${key}` : key;
      const shapeValue = shape[key];
      if (isPredicate(shapeValue)) {
        const predicate = shapeValue;
        if (predicate[absentSymbol] && !(key in object)) {
          continue;
        }
        if (predicate[optionalSymbol] && !(key in object)) {
          continue;
        }
        test(object[key], label, predicate);
      } else if (distribution_default.plainObject(shapeValue)) {
        if (!Object.hasOwn(object, key)) {
          return `Expected \`${label}\` to exist`;
        }
        const result = exact(object[key], shapeValue, label);
        if (result !== true) {
          return result;
        }
      }
    }
    if (objectKeys.size > 0) {
      const firstKey = [...objectKeys.keys()][0];
      const label = parent ? `${parent}.${firstKey}` : firstKey;
      return `Did not expect ${isArray2 ? "element" : "property"} \`${label}\` to exist, got \`${object[firstKey]}\``;
    }
    return true;
  } catch (error) {
    return error.message;
  }
}
__name(exact, "exact");

// node_modules/ow/dist/utils/of-type.js
var ofType = /* @__PURE__ */ __name((source, name, predicate) => {
  try {
    for (const item of source) {
      test(item, name, predicate, false);
    }
    return true;
  } catch (error) {
    return error.message;
  }
}, "ofType");
var of_type_default = ofType;

// node_modules/ow/dist/predicates/array.js
var ArrayPredicate = class extends Predicate {
  static {
    __name(this, "ArrayPredicate");
  }
  /**
  @hidden
  */
  constructor(options, validators) {
    super("array", options, validators);
  }
  /**
      Test an array to have a specific length.
  
      @param length - The length of the array.
      */
  length(length) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have length \`${length}\`, got \`${value.length}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.length === length, "validator")
    });
  }
  /**
      Test an array to have a minimum length.
  
      @param length - The minimum length of the array.
      */
  minLength(length) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum length of \`${length}\`, got \`${value.length}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.length >= length, "validator"),
      negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum length of \`${length - 1}\`, got \`${value.length}\``, "negatedMessage")
    });
  }
  /**
      Test an array to have a maximum length.
  
      @param length - The maximum length of the array.
      */
  maxLength(length) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum length of \`${length}\`, got \`${value.length}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.length <= length, "validator"),
      negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum length of \`${length + 1}\`, got \`${value.length}\``, "negatedMessage")
    });
  }
  /**
      Test an array to start with a specific value. The value is tested by identity, not structure.
  
      @param searchElement - The value that should be the start of the array.
      */
  startsWith(searchElement) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to start with \`${searchElement}\`, got \`${value[0]}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value[0] === searchElement, "validator")
    });
  }
  /**
      Test an array to end with a specific value. The value is tested by identity, not structure.
  
      @param searchElement - The value that should be the end of the array.
      */
  endsWith(searchElement) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to end with \`${searchElement}\`, got \`${value.at(-1)}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.at(-1) === searchElement, "validator")
    });
  }
  /**
      Test an array to include all the provided elements. The values are tested by identity, not structure.
  
      @param searchElements - The values that should be included in the array.
      */
  includes(...searchElements) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to include all elements of \`${JSON.stringify(searchElements)}\`, got \`${JSON.stringify(value)}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => searchElements.every((element) => value.includes(element)), "validator")
    });
  }
  /**
      Test an array to include any of the provided elements. The values are tested by identity, not structure.
  
      @param searchElements - The values that should be included in the array.
      */
  includesAny(...searchElements) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to include any element of \`${JSON.stringify(searchElements)}\`, got \`${JSON.stringify(value)}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => searchElements.some((element) => value.includes(element)), "validator")
    });
  }
  /**
  Test an array to be empty.
  */
  get empty() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be empty, got \`${JSON.stringify(value)}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.length === 0, "validator")
    });
  }
  /**
  Test an array to be not empty.
  */
  get nonEmpty() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to not be empty`, "message"),
      validator: /* @__PURE__ */ __name((value) => value.length > 0, "validator")
    });
  }
  /**
      Test an array to be deeply equal to the provided array.
  
      @param expected - Expected value to match.
      */
  deepEqual(expected) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to be deeply equal to \`${JSON.stringify(expected)}\`, got \`${JSON.stringify(value)}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => deepEqual(value, expected), "validator")
    });
  }
  /**
      Test all elements in the array to match to provided predicate.
  
      @param predicate - The predicate that should be applied against every individual item.
  
      @example
      ```
      ow(['a', 1], ow.array.ofType(ow.any(ow.string, ow.number)));
      ```
      */
  ofType(predicate) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, error) => `(${label}) ${error}`, "message"),
      validator: /* @__PURE__ */ __name((value) => of_type_default(value, "values", predicate), "validator")
    });
  }
  /**
      Test if the elements in the array exactly matches the elements placed at the same indices in the predicates array.
  
      @param predicates - Predicates to test the array against. Describes what the tested array should look like.
  
      @example
      ```
      ow(['1', 2], ow.array.exactShape([ow.string, ow.number]));
      ```
      */
  exactShape(predicates2) {
    const shape = predicates2;
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, message) => `${message.replace("Expected", "Expected element")} in ${label}`, "message"),
      validator: /* @__PURE__ */ __name((object) => exact(object, shape, void 0, true), "validator")
    });
  }
};

// node_modules/dot-prop/index.js
var isObject2 = /* @__PURE__ */ __name((value) => {
  const type = typeof value;
  return value !== null && (type === "object" || type === "function");
}, "isObject");
var disallowedKeys = /* @__PURE__ */ new Set([
  "__proto__",
  "prototype",
  "constructor"
]);
var maxDisallowedKeyLength = Math.max(...[...disallowedKeys].map((key) => key.length));
var MAX_ARRAY_INDEX = 1e6;
var isDigit = /* @__PURE__ */ __name((character) => character >= "0" && character <= "9", "isDigit");
function shouldCoerceToNumber(segment) {
  if (segment === "0") {
    return true;
  }
  if (/^[1-9]\d*$/.test(segment)) {
    const parsedNumber = Number.parseInt(segment, 10);
    return parsedNumber <= Number.MAX_SAFE_INTEGER && parsedNumber <= MAX_ARRAY_INDEX;
  }
  return false;
}
__name(shouldCoerceToNumber, "shouldCoerceToNumber");
function processSegment(segment, parts) {
  if (disallowedKeys.has(segment)) {
    return false;
  }
  if (segment && shouldCoerceToNumber(segment)) {
    parts.push(Number.parseInt(segment, 10));
  } else {
    parts.push(segment);
  }
  return true;
}
__name(processSegment, "processSegment");
function parsePath(path2) {
  if (typeof path2 !== "string") {
    throw new TypeError(`Expected a string, got ${typeof path2}`);
  }
  const parts = [];
  let currentSegment = "";
  let indexSegment = "";
  let hadProperty = false;
  let currentPart = "start";
  let isEscaping = false;
  let position = 0;
  for (const character of path2) {
    position++;
    if (isEscaping) {
      currentSegment += character;
      isEscaping = false;
      continue;
    }
    if (character === "\\") {
      if (currentPart === "index") {
        throw new Error(`Invalid character '${character}' in an index at position ${position}`);
      }
      if (currentPart === "indexEnd") {
        throw new Error(`Invalid character '${character}' after an index at position ${position}`);
      }
      isEscaping = true;
      currentPart = currentPart === "start" ? "property" : currentPart;
      continue;
    }
    switch (character) {
      case ".": {
        if (currentPart === "index") {
          throw new Error(`Invalid character '${character}' in an index at position ${position}`);
        }
        if (currentPart === "indexEnd") {
          currentPart = "property";
          break;
        }
        if (!processSegment(currentSegment, parts)) {
          return [];
        }
        currentSegment = "";
        currentPart = "property";
        break;
      }
      case "[": {
        if (currentPart === "index") {
          throw new Error(`Invalid character '${character}' in an index at position ${position}`);
        }
        if (currentPart === "indexEnd") {
          currentPart = "index";
          break;
        }
        if (currentPart === "property" && currentSegment.length <= maxDisallowedKeyLength && disallowedKeys.has(currentSegment)) {
          return [];
        }
        hadProperty = currentPart === "property";
        currentPart = "index";
        break;
      }
      case "]": {
        if (currentPart === "indexEnd") {
          throw new Error(`Invalid character '${character}' after an index at position ${position}`);
        }
        if (currentPart !== "index") {
          if (currentPart === "start") {
            currentPart = "property";
          }
          currentSegment += character;
          break;
        }
        if (indexSegment === "") {
          currentSegment += "[]";
          currentPart = "property";
          break;
        }
        if ((currentSegment !== "" || hadProperty) && !processSegment(currentSegment, parts)) {
          return [];
        }
        currentSegment = "";
        hadProperty = false;
        const parsedNumber = Number.parseInt(indexSegment, 10);
        const isValidInteger = parsedNumber <= MAX_ARRAY_INDEX && indexSegment === String(parsedNumber);
        parts.push(isValidInteger ? parsedNumber : indexSegment);
        indexSegment = "";
        currentPart = "indexEnd";
        break;
      }
      default: {
        if (currentPart === "index") {
          if (!isDigit(character)) {
            throw new Error(`Invalid character '${character}' in an index at position ${position}`);
          }
          indexSegment += character;
          break;
        }
        if (currentPart === "indexEnd") {
          throw new Error(`Invalid character '${character}' after an index at position ${position}`);
        }
        if (currentPart === "start") {
          currentPart = "property";
        }
        currentSegment += character;
      }
    }
  }
  if (isEscaping) {
    currentSegment += "\\";
  }
  switch (currentPart) {
    case "property": {
      if (!processSegment(currentSegment, parts)) {
        return [];
      }
      break;
    }
    case "index": {
      throw new Error("Index was not closed");
    }
    case "start": {
      parts.push("");
      break;
    }
  }
  return parts;
}
__name(parsePath, "parsePath");
function normalizePath(path2) {
  if (typeof path2 === "string") {
    return parsePath(path2);
  }
  if (Array.isArray(path2)) {
    const normalized = [];
    for (const [index, segment] of path2.entries()) {
      if (typeof segment !== "string" && typeof segment !== "number") {
        throw new TypeError(`Expected a string or number for path segment at index ${index}, got ${typeof segment}`);
      }
      if (typeof segment === "number" && !Number.isFinite(segment)) {
        throw new TypeError(`Path segment at index ${index} must be a finite number, got ${segment}`);
      }
      if (disallowedKeys.has(segment)) {
        return [];
      }
      if (typeof segment === "string" && shouldCoerceToNumber(segment)) {
        normalized.push(Number.parseInt(segment, 10));
      } else {
        normalized.push(segment);
      }
    }
    return normalized;
  }
  return [];
}
__name(normalizePath, "normalizePath");
function hasProperty(object, path2) {
  if (!isObject2(object) || typeof path2 !== "string" && !Array.isArray(path2)) {
    return false;
  }
  const pathArray = normalizePath(path2);
  if (pathArray.length === 0) {
    return false;
  }
  for (const key of pathArray) {
    if (!isObject2(object) || !(key in object)) {
      return false;
    }
    object = object[key];
  }
  return true;
}
__name(hasProperty, "hasProperty");

// node_modules/ow/dist/utils/has-items.js
var hasItems = /* @__PURE__ */ __name((source, items, maxValues = 5) => {
  const missingValues = [];
  for (const value of items) {
    if (source.has(value)) {
      continue;
    }
    missingValues.push(value);
    if (missingValues.length === maxValues) {
      return missingValues;
    }
  }
  return missingValues.length === 0 ? true : missingValues;
}, "hasItems");
var has_items_default = hasItems;

// node_modules/ow/dist/utils/of-type-deep.js
var ofTypeDeep = /* @__PURE__ */ __name((object, predicate) => {
  if (!distribution_default.plainObject(object)) {
    test(object, "deep values", predicate, false);
    return true;
  }
  return Object.values(object).every((value) => ofTypeDeep(value, predicate));
}, "ofTypeDeep");
var ofTypeDeepSafe = /* @__PURE__ */ __name((object, predicate) => {
  try {
    return ofTypeDeep(object, predicate);
  } catch (error) {
    return error.message;
  }
}, "ofTypeDeepSafe");
var of_type_deep_default = ofTypeDeepSafe;

// node_modules/ow/dist/predicates/object.js
var ObjectPredicate = class extends Predicate {
  static {
    __name(this, "ObjectPredicate");
  }
  /**
  @hidden
  */
  constructor(options, validators) {
    super("object", options, validators);
  }
  /**
  Test if an Object is a plain object.
  */
  get plain() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to be a plain object`, "message"),
      validator: /* @__PURE__ */ __name((object) => distribution_default.plainObject(object), "validator")
    });
  }
  /**
  Test an object to be empty.
  */
  get empty() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((object, label) => `Expected ${label} to be empty, got \`${JSON.stringify(object)}\``, "message"),
      validator: /* @__PURE__ */ __name((object) => Object.keys(object).length === 0, "validator")
    });
  }
  /**
  Test an object to be not empty.
  */
  get nonEmpty() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to not be empty`, "message"),
      validator: /* @__PURE__ */ __name((object) => Object.keys(object).length > 0, "validator")
    });
  }
  /**
      Test all the values in the object to match the provided predicate.
  
      @param predicate - The predicate that should be applied against every value in the object.
      */
  valuesOfType(predicate) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, error) => `(${label}) ${error}`, "message"),
      validator: /* @__PURE__ */ __name((object) => of_type_default(Object.values(object), "values", predicate), "validator")
    });
  }
  /**
      Test all the values in the object deeply to match the provided predicate.
  
      @param predicate - The predicate that should be applied against every value in the object.
      */
  deepValuesOfType(predicate) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, error) => `(${label}) ${error}`, "message"),
      validator: /* @__PURE__ */ __name((object) => of_type_deep_default(object, predicate), "validator")
    });
  }
  /**
      Test an object to be deeply equal to the provided object.
  
      @param expected - Expected object to match.
      */
  deepEqual(expected) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((object, label) => `Expected ${label} to be deeply equal to \`${JSON.stringify(expected)}\`, got \`${JSON.stringify(object)}\``, "message"),
      validator: /* @__PURE__ */ __name((object) => deepEqual(object, expected), "validator")
    });
  }
  /**
      Test an object to be of a specific instance type.
  
      @param instance - The expected instance type of the object.
      */
  instanceOf(instance) {
    return this.addValidator({
      message(object, label) {
        let { name } = object?.constructor ?? {};
        if (!name || name === "Object") {
          name = JSON.stringify(object);
        }
        return `Expected ${label} \`${name}\` to be of type \`${instance.name}\``;
      },
      validator: /* @__PURE__ */ __name((object) => object instanceof instance, "validator")
    });
  }
  /**
      Test an object to include all the provided keys. You can use [dot-notation](https://github.com/sindresorhus/dot-prop) in a key to access nested properties.
  
      @param keys - The keys that should be present in the object.
      */
  hasKeys(...keys2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, missingKeys) => `Expected ${label} to have keys \`${JSON.stringify(missingKeys)}\``, "message"),
      validator: /* @__PURE__ */ __name((object) => has_items_default({
        has: /* @__PURE__ */ __name((item) => hasProperty(object, item), "has")
      }, keys2), "validator")
    });
  }
  /**
      Test an object to include any of the provided keys. You can use [dot-notation](https://github.com/sindresorhus/dot-prop) in a key to access nested properties.
  
      @param keys - The keys that could be a key in the object.
      */
  hasAnyKeys(...keys2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to have any key of \`${JSON.stringify(keys2)}\``, "message"),
      validator: /* @__PURE__ */ __name((object) => keys2.some((key) => hasProperty(object, key)), "validator")
    });
  }
  /**
      Test an object to match the `shape` partially. This means that it ignores unexpected properties. The shape comparison is deep.
  
      The shape is an object which describes how the tested object should look like. The keys are the same as the source object and the values are predicates.
  
      @param shape - Shape to test the object against.
  
      @example
      ```
      import ow from 'ow';
  
      const object = {
          unicorn: '🦄',
          rainbow: '🌈'
      };
  
      ow(object, ow.object.partialShape({
          unicorn: ow.string
      }));
      ```
      */
  partialShape(shape) {
    return this.addValidator({
      // TODO: Improve this when message handling becomes smarter
      message: /* @__PURE__ */ __name((_, label, message) => `${message.replace("Expected", "Expected property")} in ${label}`, "message"),
      validator: /* @__PURE__ */ __name((object) => partial(object, shape), "validator")
    });
  }
  /**
      Test an object to match the `shape` exactly. This means that will fail if it comes across unexpected properties. The shape comparison is deep.
  
      The shape is an object which describes how the tested object should look like. The keys are the same as the source object and the values are predicates.
  
      @param shape - Shape to test the object against.
  
      @example
      ```
      import ow from 'ow';
  
      ow({unicorn: '🦄'}, ow.object.exactShape({
          unicorn: ow.string
      }));
      ```
      */
  exactShape(shape) {
    return this.addValidator({
      // TODO: Improve this when message handling becomes smarter
      message: /* @__PURE__ */ __name((_, label, message) => `${message.replace("Expected", "Expected property")} in ${label}`, "message"),
      validator: /* @__PURE__ */ __name((object) => exact(object, shape), "validator")
    });
  }
};

// node_modules/ow/dist/predicates/date.js
var DatePredicate = class extends Predicate {
  static {
    __name(this, "DatePredicate");
  }
  /**
  @hidden
  */
  constructor(options, validators) {
    super("date", options, validators);
  }
  /**
      Test a date to be before another date.
  
      @param date - Maximum value.
      */
  before(date) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} ${value.toISOString()} to be before ${date.toISOString()}`, "message"),
      validator: /* @__PURE__ */ __name((value) => value.getTime() < date.getTime(), "validator")
    });
  }
  /**
      Test a date to be before another date.
  
      @param date - Minimum value.
      */
  after(date) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} ${value.toISOString()} to be after ${date.toISOString()}`, "message"),
      validator: /* @__PURE__ */ __name((value) => value.getTime() > date.getTime(), "validator")
    });
  }
};

// node_modules/ow/dist/predicates/error.js
var ErrorPredicate = class extends Predicate {
  static {
    __name(this, "ErrorPredicate");
  }
  /**
  @hidden
  */
  constructor(options, validators) {
    super("error", options, validators);
  }
  /**
      Test an error to have a specific name.
  
      @param expected - Expected name of the Error.
      */
  name(expected) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((error, label) => `Expected ${label} to have name \`${expected}\`, got \`${error.name}\``, "message"),
      validator: /* @__PURE__ */ __name((error) => error.name === expected, "validator")
    });
  }
  /**
      Test an error to have a specific message.
  
      @param expected - Expected message of the Error.
      */
  message(expected) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((error, label) => `Expected ${label} message to be \`${expected}\`, got \`${error.message}\``, "message"),
      validator: /* @__PURE__ */ __name((error) => error.message === expected, "validator")
    });
  }
  /**
      Test the error message to include a specific message.
  
      @param message - Message that should be included in the error.
      */
  messageIncludes(message) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((error, label) => `Expected ${label} message to include \`${message}\`, got \`${error.message}\``, "message"),
      validator: /* @__PURE__ */ __name((error) => error.message.includes(message), "validator")
    });
  }
  /**
      Test the error object to have specific keys.
  
      @param keys - One or more keys which should be part of the error object.
      */
  hasKeys(...keys2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label) => `Expected ${label} message to have keys \`${keys2.join("`, `")}\``, "message"),
      validator: /* @__PURE__ */ __name((error) => keys2.every((key) => Object.hasOwn(error, key)), "validator")
    });
  }
  /**
      Test an error to be of a specific instance type.
  
      @param instance - The expected instance type of the error.
      */
  instanceOf(instance) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((error, label) => `Expected ${label} \`${error.name}\` to be of type \`${instance.name}\``, "message"),
      validator: /* @__PURE__ */ __name((error) => error instanceof instance, "validator")
    });
  }
  /**
  Test an Error to be a TypeError.
  */
  get typeError() {
    return this.instanceOf(TypeError);
  }
  /**
  Test an Error to be an EvalError.
  */
  get evalError() {
    return this.instanceOf(EvalError);
  }
  /**
  Test an Error to be a RangeError.
  */
  get rangeError() {
    return this.instanceOf(RangeError);
  }
  /**
  Test an Error to be a ReferenceError.
  */
  get referenceError() {
    return this.instanceOf(ReferenceError);
  }
  /**
  Test an Error to be a SyntaxError.
  */
  get syntaxError() {
    return this.instanceOf(SyntaxError);
  }
  /**
  Test an Error to be a URIError.
  */
  get uriError() {
    return this.instanceOf(URIError);
  }
};

// node_modules/ow/dist/predicates/map.js
var MapPredicate = class extends Predicate {
  static {
    __name(this, "MapPredicate");
  }
  /**
  @hidden
  */
  constructor(options, validators) {
    super("Map", options, validators);
  }
  /**
      Test a Map to have a specific size.
  
      @param size - The size of the Map.
      */
  size(size) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((map, label) => `Expected ${label} to have size \`${size}\`, got \`${map.size}\``, "message"),
      validator: /* @__PURE__ */ __name((map) => map.size === size, "validator")
    });
  }
  /**
      Test an Map to have a minimum size.
  
      @param size - The minimum size of the Map.
      */
  minSize(size) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((map, label) => `Expected ${label} to have a minimum size of \`${size}\`, got \`${map.size}\``, "message"),
      validator: /* @__PURE__ */ __name((map) => map.size >= size, "validator"),
      negatedMessage: /* @__PURE__ */ __name((map, label) => `Expected ${label} to have a maximum size of \`${size - 1}\`, got \`${map.size}\``, "negatedMessage")
    });
  }
  /**
      Test an Map to have a maximum size.
  
      @param size - The maximum size of the Map.
      */
  maxSize(size) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((map, label) => `Expected ${label} to have a maximum size of \`${size}\`, got \`${map.size}\``, "message"),
      validator: /* @__PURE__ */ __name((map) => map.size <= size, "validator"),
      negatedMessage: /* @__PURE__ */ __name((map, label) => `Expected ${label} to have a minimum size of \`${size + 1}\`, got \`${map.size}\``, "negatedMessage")
    });
  }
  /**
      Test a Map to include all the provided keys. The keys are tested by identity, not structure.
  
      @param keys - The keys that should be a key in the Map.
      */
  hasKeys(...keys2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, missingKeys) => `Expected ${label} to have keys \`${JSON.stringify(missingKeys)}\``, "message"),
      validator: /* @__PURE__ */ __name((map) => has_items_default(map, keys2), "validator")
    });
  }
  /**
      Test a Map to include any of the provided keys. The keys are tested by identity, not structure.
  
      @param keys - The keys that could be a key in the Map.
      */
  hasAnyKeys(...keys2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to have any key of \`${JSON.stringify(keys2)}\``, "message"),
      validator: /* @__PURE__ */ __name((map) => keys2.some((key) => map.has(key)), "validator")
    });
  }
  /**
      Test a Map to include all the provided values. The values are tested by identity, not structure.
  
      @param values - The values that should be a value in the Map.
      */
  hasValues(...values) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, missingValues) => `Expected ${label} to have values \`${JSON.stringify(missingValues)}\``, "message"),
      validator: /* @__PURE__ */ __name((map) => has_items_default(new Set(map.values()), values), "validator")
    });
  }
  /**
      Test a Map to include any of the provided values. The values are tested by identity, not structure.
  
      @param values - The values that could be a value in the Map.
      */
  hasAnyValues(...values) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to have any value of \`${JSON.stringify(values)}\``, "message"),
      validator(map) {
        const valueSet = new Set(map.values());
        return values.some((key) => valueSet.has(key));
      }
    });
  }
  /**
      Test all the keys in the Map to match the provided predicate.
  
      @param predicate - The predicate that should be applied against every key in the Map.
      */
  keysOfType(predicate) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, error) => `(${label}) ${error}`, "message"),
      validator: /* @__PURE__ */ __name((map) => of_type_default(map.keys(), "keys", predicate), "validator")
    });
  }
  /**
      Test all the values in the Map to match the provided predicate.
  
      @param predicate - The predicate that should be applied against every value in the Map.
      */
  valuesOfType(predicate) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, error) => `(${label}) ${error}`, "message"),
      validator: /* @__PURE__ */ __name((map) => of_type_default(map.values(), "values", predicate), "validator")
    });
  }
  /**
  Test a Map to be empty.
  */
  get empty() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((map, label) => `Expected ${label} to be empty, got \`${JSON.stringify([...map])}\``, "message"),
      validator: /* @__PURE__ */ __name((map) => map.size === 0, "validator")
    });
  }
  /**
  Test a Map to be not empty.
  */
  get nonEmpty() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to not be empty`, "message"),
      validator: /* @__PURE__ */ __name((map) => map.size > 0, "validator")
    });
  }
  /**
      Test a Map to be deeply equal to the provided Map.
  
      @param expected - Expected Map to match.
      */
  deepEqual(expected) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((map, label) => `Expected ${label} to be deeply equal to \`${JSON.stringify([...expected])}\`, got \`${JSON.stringify([...map])}\``, "message"),
      validator: /* @__PURE__ */ __name((map) => deepEqual(map, expected), "validator")
    });
  }
};

// node_modules/ow/dist/predicates/weak-map.js
var WeakMapPredicate = class extends Predicate {
  static {
    __name(this, "WeakMapPredicate");
  }
  /**
  @hidden
  */
  constructor(options, validators) {
    super("WeakMap", options, validators);
  }
  /**
      Test a WeakMap to include all the provided keys. The keys are tested by identity, not structure.
  
      @param keys - The keys that should be a key in the WeakMap.
      */
  hasKeys(...keys2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, missingKeys) => `Expected ${label} to have keys \`${JSON.stringify(missingKeys)}\``, "message"),
      validator: /* @__PURE__ */ __name((map) => has_items_default(map, keys2), "validator")
    });
  }
  /**
      Test a WeakMap to include any of the provided keys. The keys are tested by identity, not structure.
  
      @param keys - The keys that could be a key in the WeakMap.
      */
  hasAnyKeys(...keys2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to have any key of \`${JSON.stringify(keys2)}\``, "message"),
      validator: /* @__PURE__ */ __name((map) => keys2.some((key) => map.has(key)), "validator")
    });
  }
};

// node_modules/ow/dist/predicates/set.js
var SetPredicate = class extends Predicate {
  static {
    __name(this, "SetPredicate");
  }
  /**
  @hidden
  */
  constructor(options, validators) {
    super("Set", options, validators);
  }
  /**
      Test a Set to have a specific size.
  
      @param size - The size of the Set.
      */
  size(size) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((set, label) => `Expected ${label} to have size \`${size}\`, got \`${set.size}\``, "message"),
      validator: /* @__PURE__ */ __name((set) => set.size === size, "validator")
    });
  }
  /**
      Test a Set to have a minimum size.
  
      @param size - The minimum size of the Set.
      */
  minSize(size) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((set, label) => `Expected ${label} to have a minimum size of \`${size}\`, got \`${set.size}\``, "message"),
      validator: /* @__PURE__ */ __name((set) => set.size >= size, "validator"),
      negatedMessage: /* @__PURE__ */ __name((set, label) => `Expected ${label} to have a maximum size of \`${size - 1}\`, got \`${set.size}\``, "negatedMessage")
    });
  }
  /**
      Test a Set to have a maximum size.
  
      @param size - The maximum size of the Set.
      */
  maxSize(size) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((set, label) => `Expected ${label} to have a maximum size of \`${size}\`, got \`${set.size}\``, "message"),
      validator: /* @__PURE__ */ __name((set) => set.size <= size, "validator"),
      negatedMessage: /* @__PURE__ */ __name((set, label) => `Expected ${label} to have a minimum size of \`${size + 1}\`, got \`${set.size}\``, "negatedMessage")
    });
  }
  /**
      Test a Set to include all the provided items. The items are tested by identity, not structure.
  
      @param items - The items that should be a item in the Set.
      */
  has(...items) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, missingItems) => `Expected ${label} to have items \`${JSON.stringify(missingItems)}\``, "message"),
      validator: /* @__PURE__ */ __name((set) => has_items_default(set, items), "validator")
    });
  }
  /**
      Test a Set to include any of the provided items. The items are tested by identity, not structure.
  
      @param items - The items that could be a item in the Set.
      */
  hasAny(...items) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to have any item of \`${JSON.stringify(items)}\``, "message"),
      validator: /* @__PURE__ */ __name((set) => items.some((item) => set.has(item)), "validator")
    });
  }
  /**
      Test all the items in the Set to match the provided predicate.
  
      @param predicate - The predicate that should be applied against every item in the Set.
      */
  ofType(predicate) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, error) => `(${label}) ${error}`, "message"),
      validator: /* @__PURE__ */ __name((set) => of_type_default(set, "values", predicate), "validator")
    });
  }
  /**
  Test a Set to be empty.
  */
  get empty() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((set, label) => `Expected ${label} to be empty, got \`${JSON.stringify([...set])}\``, "message"),
      validator: /* @__PURE__ */ __name((set) => set.size === 0, "validator")
    });
  }
  /**
  Test a Set to be not empty.
  */
  get nonEmpty() {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to not be empty`, "message"),
      validator: /* @__PURE__ */ __name((set) => set.size > 0, "validator")
    });
  }
  /**
      Test a Set to be deeply equal to the provided Set.
  
      @param expected - Expected Set to match.
      */
  deepEqual(expected) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((set, label) => `Expected ${label} to be deeply equal to \`${JSON.stringify([...expected])}\`, got \`${JSON.stringify([...set])}\``, "message"),
      validator: /* @__PURE__ */ __name((set) => deepEqual(set, expected), "validator")
    });
  }
};

// node_modules/ow/dist/predicates/weak-set.js
var WeakSetPredicate = class extends Predicate {
  static {
    __name(this, "WeakSetPredicate");
  }
  /**
  @hidden
  */
  constructor(options, validators) {
    super("WeakSet", options, validators);
  }
  /**
      Test a WeakSet to include all the provided items. The items are tested by identity, not structure.
  
      @param items - The items that should be a item in the WeakSet.
      */
  has(...items) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label, missingItems) => `Expected ${label} to have items \`${JSON.stringify(missingItems)}\``, "message"),
      validator: /* @__PURE__ */ __name((set) => has_items_default(set, items), "validator")
    });
  }
  /**
      Test a WeakSet to include any of the provided items. The items are tested by identity, not structure.
  
      @param items - The items that could be a item in the WeakSet.
      */
  hasAny(...items) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((_, label) => `Expected ${label} to have any item of \`${JSON.stringify(items)}\``, "message"),
      validator: /* @__PURE__ */ __name((set) => items.some((item) => set.has(item)), "validator")
    });
  }
};

// node_modules/ow/dist/predicates/typed-array.js
var TypedArrayPredicate = class extends Predicate {
  static {
    __name(this, "TypedArrayPredicate");
  }
  typeName;
  /**
  @hidden
  */
  constructor(type, options, validators) {
    super(type, options, validators);
    this.typeName = type;
  }
  /**
      Test a typed array to have a specific byte length.
  
      @param byteLength - The byte length of the typed array.
      */
  byteLength(byteLength2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.byteLength === byteLength2, "validator")
    });
  }
  /**
      Test a typed array to have a minimum byte length.
  
      @param byteLength - The minimum byte length of the typed array.
      */
  minByteLength(byteLength2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.byteLength >= byteLength2, "validator"),
      negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum byte length of \`${byteLength2 - 1}\`, got \`${value.byteLength}\``, "negatedMessage")
    });
  }
  /**
      Test a typed array to have a minimum byte length.
  
      @param length - The minimum byte length of the typed array.
      */
  maxByteLength(byteLength2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.byteLength <= byteLength2, "validator"),
      negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum byte length of \`${byteLength2 + 1}\`, got \`${value.byteLength}\``, "negatedMessage")
    });
  }
  /**
      Test a typed array to have a specific length.
  
      @param length - The length of the typed array.
      */
  length(length) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have length \`${length}\`, got \`${value.length}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.length === length, "validator")
    });
  }
  /**
      Test a typed array to have a minimum length.
  
      @param length - The minimum length of the typed array.
      */
  minLength(length) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum length of \`${length}\`, got \`${value.length}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.length >= length, "validator"),
      negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum length of \`${length - 1}\`, got \`${value.length}\``, "negatedMessage")
    });
  }
  /**
      Test a typed array to have a maximum length.
  
      @param length - The maximum length of the typed array.
      */
  maxLength(length) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum length of \`${length}\`, got \`${value.length}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.length <= length, "validator"),
      negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum length of \`${length + 1}\`, got \`${value.length}\``, "negatedMessage")
    });
  }
  /**
  @hidden
  */
  withValidators(validators) {
    const Constructor = this.constructor;
    return new Constructor(this.typeName, this.options, validators);
  }
};

// node_modules/ow/dist/predicates/array-buffer.js
var ArrayBufferPredicate = class extends Predicate {
  static {
    __name(this, "ArrayBufferPredicate");
  }
  typeName;
  /**
  @hidden
  */
  constructor(type, options, validators) {
    super(type, options, validators);
    this.typeName = type;
  }
  /**
      Test an array buffer to have a specific byte length.
  
      @param byteLength - The byte length of the array buffer.
      */
  byteLength(byteLength2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.byteLength === byteLength2, "validator")
    });
  }
  /**
      Test an array buffer to have a minimum byte length.
  
      @param byteLength - The minimum byte length of the array buffer.
      */
  minByteLength(byteLength2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.byteLength >= byteLength2, "validator"),
      negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum byte length of \`${byteLength2 - 1}\`, got \`${value.byteLength}\``, "negatedMessage")
    });
  }
  /**
      Test an array buffer to have a minimum byte length.
  
      @param length - The minimum byte length of the array buffer.
      */
  maxByteLength(byteLength2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.byteLength <= byteLength2, "validator"),
      negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum byte length of \`${byteLength2 + 1}\`, got \`${value.byteLength}\``, "negatedMessage")
    });
  }
  /**
  @hidden
  */
  withValidators(validators) {
    const Constructor = this.constructor;
    return new Constructor(this.typeName, this.options, validators);
  }
};

// node_modules/ow/dist/predicates/data-view.js
var DataViewPredicate = class extends Predicate {
  static {
    __name(this, "DataViewPredicate");
  }
  /**
  @hidden
  */
  constructor(options, validators) {
    super("DataView", options, validators);
  }
  /**
      Test a DataView to have a specific byte length.
  
      @param byteLength - The byte length of the DataView.
      */
  byteLength(byteLength2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.byteLength === byteLength2, "validator")
    });
  }
  /**
      Test a DataView to have a minimum byte length.
  
      @param byteLength - The minimum byte length of the DataView.
      */
  minByteLength(byteLength2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.byteLength >= byteLength2, "validator"),
      negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum byte length of \`${byteLength2 - 1}\`, got \`${value.byteLength}\``, "negatedMessage")
    });
  }
  /**
      Test a DataView to have a minimum byte length.
  
      @param length - The minimum byte length of the DataView.
      */
  maxByteLength(byteLength2) {
    return this.addValidator({
      message: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a maximum byte length of \`${byteLength2}\`, got \`${value.byteLength}\``, "message"),
      validator: /* @__PURE__ */ __name((value) => value.byteLength <= byteLength2, "validator"),
      negatedMessage: /* @__PURE__ */ __name((value, label) => `Expected ${label} to have a minimum byte length of \`${byteLength2 + 1}\`, got \`${value.byteLength}\``, "negatedMessage")
    });
  }
};

// node_modules/ow/dist/predicates/any.js
var AnyPredicate = class {
  static {
    __name(this, "AnyPredicate");
  }
  [optionalSymbol];
  [nullableSymbol];
  predicates;
  options;
  constructor(predicates2, options = {}) {
    this.predicates = predicates2;
    this.options = options;
    if (this.options.optional === true) {
      this[optionalSymbol] = true;
    }
    if (this.options.nullable === true) {
      this[nullableSymbol] = true;
    }
  }
  [testSymbol](value, main, label, idLabel) {
    const errors = /* @__PURE__ */ new Map();
    for (const predicate of this.predicates) {
      try {
        main(value, label, predicate, idLabel);
        return;
      } catch (error) {
        if (this.options.optional === true && value === void 0 || this.options.nullable === true && value === null) {
          return;
        }
        if (error instanceof ArgumentError) {
          for (const [key, value2] of error.validationErrors.entries()) {
            const alreadyPresent = errors.get(key);
            errors.set(key, /* @__PURE__ */ new Set([...alreadyPresent ?? [], ...value2]));
          }
        }
      }
    }
    if (errors.size > 0) {
      const message = generateArgumentErrorMessage(errors, true);
      throw new ArgumentError(`Any predicate failed with the following errors:
${message}`, main, errors);
    }
  }
};

// node_modules/ow/dist/predicates.js
var predicates = /* @__PURE__ */ __name((object, options) => {
  Object.defineProperties(object, {
    string: {
      get: /* @__PURE__ */ __name(() => new StringPredicate(options), "get")
    },
    number: {
      get: /* @__PURE__ */ __name(() => new NumberPredicate(options), "get")
    },
    bigint: {
      get: /* @__PURE__ */ __name(() => new BigIntPredicate(options), "get")
    },
    boolean: {
      get: /* @__PURE__ */ __name(() => new BooleanPredicate(options), "get")
    },
    undefined: {
      get: /* @__PURE__ */ __name(() => new Predicate("undefined", options), "get")
    },
    null: {
      get: /* @__PURE__ */ __name(() => new Predicate("null", options), "get")
    },
    nullOrUndefined: {
      get: /* @__PURE__ */ __name(() => new Predicate("nullOrUndefined", options), "get")
    },
    nan: {
      get: /* @__PURE__ */ __name(() => new Predicate("nan", options), "get")
    },
    symbol: {
      get: /* @__PURE__ */ __name(() => new Predicate("symbol", options), "get")
    },
    array: {
      get: /* @__PURE__ */ __name(() => new ArrayPredicate(options), "get")
    },
    object: {
      get: /* @__PURE__ */ __name(() => new ObjectPredicate(options), "get")
    },
    date: {
      get: /* @__PURE__ */ __name(() => new DatePredicate(options), "get")
    },
    error: {
      get: /* @__PURE__ */ __name(() => new ErrorPredicate(options), "get")
    },
    map: {
      get: /* @__PURE__ */ __name(() => new MapPredicate(options), "get")
    },
    weakMap: {
      get: /* @__PURE__ */ __name(() => new WeakMapPredicate(options), "get")
    },
    set: {
      get: /* @__PURE__ */ __name(() => new SetPredicate(options), "get")
    },
    weakSet: {
      get: /* @__PURE__ */ __name(() => new WeakSetPredicate(options), "get")
    },
    function: {
      get: /* @__PURE__ */ __name(() => new Predicate("Function", options), "get")
    },
    regExp: {
      get: /* @__PURE__ */ __name(() => new Predicate("RegExp", options), "get")
    },
    promise: {
      get: /* @__PURE__ */ __name(() => new Predicate("Promise", options), "get")
    },
    typedArray: {
      get: /* @__PURE__ */ __name(() => new TypedArrayPredicate("TypedArray", options), "get")
    },
    int8Array: {
      get: /* @__PURE__ */ __name(() => new TypedArrayPredicate("Int8Array", options), "get")
    },
    uint8Array: {
      get: /* @__PURE__ */ __name(() => new TypedArrayPredicate("Uint8Array", options), "get")
    },
    uint8ClampedArray: {
      get: /* @__PURE__ */ __name(() => new TypedArrayPredicate("Uint8ClampedArray", options), "get")
    },
    int16Array: {
      get: /* @__PURE__ */ __name(() => new TypedArrayPredicate("Int16Array", options), "get")
    },
    uint16Array: {
      get: /* @__PURE__ */ __name(() => new TypedArrayPredicate("Uint16Array", options), "get")
    },
    int32Array: {
      get: /* @__PURE__ */ __name(() => new TypedArrayPredicate("Int32Array", options), "get")
    },
    uint32Array: {
      get: /* @__PURE__ */ __name(() => new TypedArrayPredicate("Uint32Array", options), "get")
    },
    float32Array: {
      get: /* @__PURE__ */ __name(() => new TypedArrayPredicate("Float32Array", options), "get")
    },
    float64Array: {
      get: /* @__PURE__ */ __name(() => new TypedArrayPredicate("Float64Array", options), "get")
    },
    arrayBuffer: {
      get: /* @__PURE__ */ __name(() => new ArrayBufferPredicate("ArrayBuffer", options), "get")
    },
    sharedArrayBuffer: {
      get: /* @__PURE__ */ __name(() => new ArrayBufferPredicate("SharedArrayBuffer", options), "get")
    },
    dataView: {
      get: /* @__PURE__ */ __name(() => new DataViewPredicate(options), "get")
    },
    iterable: {
      get: /* @__PURE__ */ __name(() => new Predicate("Iterable", options), "get")
    },
    any: {
      value: /* @__PURE__ */ __name((...predicates2) => new AnyPredicate(predicates2, options), "value")
    }
  });
  return object;
}, "predicates");
var predicates_default = predicates;

// node_modules/ow/dist/modifiers.js
var modifiers = /* @__PURE__ */ __name((object) => {
  Object.defineProperties(object, {
    optional: {
      get() {
        return predicates_default({}, { optional: true });
      }
    },
    nullable: {
      get() {
        return predicates_default({}, { nullable: true });
      }
    },
    absent: {
      get() {
        return predicates_default({}, { absent: true });
      }
    }
  });
  return object;
}, "modifiers");
var modifiers_default = modifiers;

// node_modules/ow/dist/index.js
var ow = /* @__PURE__ */ __name((value, labelOrPredicate, predicate) => {
  if (!isPredicate(labelOrPredicate) && typeof labelOrPredicate !== "string") {
    throw new TypeError(`Expected second argument to be a predicate or a string, got \`${typeof labelOrPredicate}\``);
  }
  if (isPredicate(labelOrPredicate)) {
    const stackFrames = callsites();
    test(value, () => inferLabel(stackFrames), labelOrPredicate);
    return;
  }
  test(value, labelOrPredicate, predicate);
}, "ow");
Object.defineProperties(ow, {
  isValid: {
    value(value, predicate) {
      try {
        test(value, "", predicate);
        return true;
      } catch {
        return false;
      }
    }
  },
  validate: {
    value(value, labelOrPredicate, predicate) {
      try {
        if (isPredicate(labelOrPredicate)) {
          const stackFrames = callsites();
          test(value, () => inferLabel(stackFrames), labelOrPredicate);
        } else {
          test(value, labelOrPredicate, predicate);
        }
        return {
          success: true,
          value
        };
      } catch (error) {
        if (error instanceof ArgumentError) {
          return {
            success: false,
            error
          };
        }
        throw error;
      }
    }
  },
  isPredicate: {
    value: isPredicate
  },
  create: {
    value: /* @__PURE__ */ __name((labelOrPredicate, predicate) => (value, label) => {
      if (isPredicate(labelOrPredicate)) {
        const stackFrames = callsites();
        test(value, label ?? (() => inferLabel(stackFrames)), labelOrPredicate);
        return;
      }
      test(value, label ?? labelOrPredicate, predicate);
    }, "value")
  }
});
var _ow = predicates_default(modifiers_default(ow));
var dist_default2 = _ow;

// src/hooks/options-validation.ts
var validationSchema = {
  proxyUrl: dist_default2.optional.string.url,
  useHeaderGenerator: dist_default2.optional.boolean,
  headerGeneratorOptions: dist_default2.optional.object,
  insecureHTTPParser: dist_default2.optional.boolean,
  sessionToken: dist_default2.optional.object
};
function optionsValidationHandler(options) {
  dist_default2(options, dist_default2.object.partialShape(validationSchema));
}
__name(optionsValidationHandler, "optionsValidationHandler");

// src/hooks/referer.ts
var import_node_url5 = require("node:url");
var refererHook = /* @__PURE__ */ __name((options, response) => {
  const url = options.url;
  const resUrl = new import_node_url5.URL(response.url);
  const policy = response.headers["referer-policy"] || "strict-origin-when-cross-origin";
  if (policy === "no-referrer") {
    delete options.headers.referer;
  } else if (policy === "no-referrer-when-downgrade") {
    if (resUrl.protocol === "https:" && url.protocol === "http:") {
      delete options.headers.referer;
    } else {
      options.headers.referer = `${resUrl.origin}${resUrl.pathname}${resUrl.search}`;
    }
  } else if (policy === "origin") {
    options.headers.referer = resUrl.origin;
  } else if (policy === "origin-when-cross-origin") {
    if (url.origin === resUrl.origin) {
      options.headers.referer = `${resUrl.origin}${resUrl.pathname}${resUrl.search}`;
    } else {
      options.headers.referer = resUrl.origin;
    }
  } else if (policy === "same-origin") {
    if (url.origin === resUrl.origin) {
      options.headers.referer = `${resUrl.origin}${resUrl.pathname}${resUrl.search}`;
    } else {
      delete options.headers.referer;
    }
  } else if (policy === "strict-origin") {
    if (resUrl.protocol === "https:" && url.protocol === "http:") {
      delete options.headers.referer;
    } else {
      options.headers.referer = resUrl.origin;
    }
  } else if (policy === "strict-origin-when-cross-origin") {
    if (url.origin === resUrl.origin) {
      options.headers.referer = `${resUrl.origin}${resUrl.pathname}${resUrl.search}`;
    } else if (resUrl.protocol === "https:" && url.protocol === "http:") {
      delete options.headers.referer;
    } else {
      options.headers.referer = resUrl.origin;
    }
  } else if (policy === "unsafe-url") {
    options.headers.referer = `${resUrl.origin}${resUrl.pathname}${resUrl.search}`;
  }
}, "refererHook");

// src/hooks/storage.ts
var Storage = class {
  static {
    __name(this, "Storage");
  }
  storage;
  constructor() {
    this.storage = /* @__PURE__ */ new WeakMap();
  }
  get(token) {
    if (!token) {
      return;
    }
    if (!this.storage.has(token)) {
      this.storage.set(token, {});
    }
    return this.storage.get(token);
  }
};
var storage = new Storage();
var sessionDataHook = /* @__PURE__ */ __name((options) => {
  options.context.sessionData = storage.get(options.context.sessionToken);
}, "sessionDataHook");

// src/hooks/tls.ts
var import_node_tls4 = require("node:tls");
var supportsFirefoxFully = (() => {
  try {
    (0, import_node_tls4.createSecureContext)({ ecdhCurve: "ffdhe2048:ffdhe3072" });
    return true;
  } catch {
    return false;
  }
})();
var SSL_OP_TLSEXT_PADDING = 1 << 4;
var SSL_OP_NO_ENCRYPT_THEN_MAC = 1 << 19;
var ecdhCurve = {
  firefox: (supportsFirefoxFully ? [
    "X25519",
    "prime256v1",
    "secp384r1",
    "secp521r1",
    "ffdhe2048",
    "ffdhe3072"
  ] : [
    "X25519",
    "prime256v1",
    "secp384r1",
    "secp521r1"
  ]).join(":"),
  chrome: [
    "X25519",
    "prime256v1",
    "secp384r1"
  ].join(":"),
  safari: [
    "X25519",
    "prime256v1",
    "secp384r1",
    "secp521r1"
  ].join(":")
};
var sigalgs = {
  firefox: [
    "ecdsa_secp256r1_sha256",
    "ecdsa_secp384r1_sha384",
    "ecdsa_secp521r1_sha512",
    "rsa_pss_rsae_sha256",
    "rsa_pss_rsae_sha384",
    "rsa_pss_rsae_sha512",
    "rsa_pkcs1_sha256",
    "rsa_pkcs1_sha384",
    "rsa_pkcs1_sha512",
    "ECDSA+SHA1",
    "rsa_pkcs1_sha1"
  ].join(":"),
  chrome: [
    "ecdsa_secp256r1_sha256",
    "rsa_pss_rsae_sha256",
    "rsa_pkcs1_sha256",
    "ecdsa_secp384r1_sha384",
    "rsa_pss_rsae_sha384",
    "rsa_pkcs1_sha384",
    "rsa_pss_rsae_sha512",
    "rsa_pkcs1_sha512"
  ].join(":"),
  safari: [
    "ecdsa_secp256r1_sha256",
    "rsa_pss_rsae_sha256",
    "rsa_pkcs1_sha256",
    "ecdsa_secp384r1_sha384",
    "ECDSA+SHA1",
    "rsa_pss_rsae_sha384",
    "rsa_pkcs1_sha384",
    "rsa_pss_rsae_sha512",
    "rsa_pkcs1_sha512",
    "RSA+SHA1"
  ].join(":")
};
var knownCiphers = {
  chrome: [
    // Chrome v92
    "TLS_AES_128_GCM_SHA256",
    "TLS_AES_256_GCM_SHA384",
    "TLS_CHACHA20_POLY1305_SHA256",
    "ECDHE-ECDSA-AES128-GCM-SHA256",
    "ECDHE-RSA-AES128-GCM-SHA256",
    "ECDHE-ECDSA-AES256-GCM-SHA384",
    "ECDHE-RSA-AES256-GCM-SHA384",
    "ECDHE-ECDSA-CHACHA20-POLY1305",
    "ECDHE-RSA-CHACHA20-POLY1305",
    // Legacy:
    "ECDHE-RSA-AES128-SHA",
    "ECDHE-RSA-AES256-SHA",
    "AES128-GCM-SHA256",
    "AES256-GCM-SHA384",
    "AES128-SHA",
    "AES256-SHA"
  ].join(":"),
  firefox: [
    // Firefox v91
    "TLS_AES_128_GCM_SHA256",
    "TLS_CHACHA20_POLY1305_SHA256",
    "TLS_AES_256_GCM_SHA384",
    "ECDHE-ECDSA-AES128-GCM-SHA256",
    "ECDHE-RSA-AES128-GCM-SHA256",
    "ECDHE-ECDSA-CHACHA20-POLY1305",
    "ECDHE-RSA-CHACHA20-POLY1305",
    "ECDHE-ECDSA-AES256-GCM-SHA384",
    "ECDHE-RSA-AES256-GCM-SHA384",
    // Legacy:
    "ECDHE-ECDSA-AES256-SHA",
    "ECDHE-ECDSA-AES128-SHA",
    "ECDHE-RSA-AES128-SHA",
    "ECDHE-RSA-AES256-SHA",
    "AES128-GCM-SHA256",
    "AES256-GCM-SHA384",
    "AES128-SHA",
    "AES256-SHA",
    "DES-CBC3-SHA"
  ].join(":"),
  safari: [
    // Safari v14
    "TLS_AES_128_GCM_SHA256",
    "TLS_AES_256_GCM_SHA384",
    "TLS_CHACHA20_POLY1305_SHA256",
    "ECDHE-ECDSA-AES256-GCM-SHA384",
    "ECDHE-ECDSA-AES128-GCM-SHA256",
    "ECDHE-ECDSA-CHACHA20-POLY1305",
    "ECDHE-RSA-AES256-GCM-SHA384",
    "ECDHE-RSA-AES128-GCM-SHA256",
    "ECDHE-RSA-CHACHA20-POLY1305",
    // Legacy:
    "ECDHE-ECDSA-AES256-SHA384",
    "ECDHE-ECDSA-AES128-SHA256",
    "ECDHE-ECDSA-AES256-SHA",
    "ECDHE-ECDSA-AES128-SHA",
    "ECDHE-RSA-AES256-SHA384",
    "ECDHE-RSA-AES128-SHA256",
    "ECDHE-RSA-AES256-SHA",
    "ECDHE-RSA-AES128-SHA",
    "AES256-GCM-SHA384",
    "AES128-GCM-SHA256",
    "AES256-SHA256",
    "AES128-SHA256",
    "AES256-SHA",
    "AES128-SHA",
    "ECDHE-ECDSA-DES-CBC3-SHA",
    "ECDHE-RSA-DES-CBC3-SHA",
    "DES-CBC3-SHA"
  ].join(":")
};
var minVersion = {
  firefox: "TLSv1.2",
  chrome: "TLSv1",
  safari: "TLSv1.2"
};
var maxVersion = {
  firefox: "TLSv1.3",
  chrome: "TLSv1.3",
  safari: "TLSv1.3"
};
var secureOptions = {
  firefox: SSL_OP_TLSEXT_PADDING | SSL_OP_NO_ENCRYPT_THEN_MAC,
  chrome: SSL_OP_TLSEXT_PADDING | SSL_OP_NO_ENCRYPT_THEN_MAC,
  safari: SSL_OP_TLSEXT_PADDING | SSL_OP_NO_ENCRYPT_THEN_MAC
};
var requestOCSP = {
  firefox: true,
  chrome: true,
  safari: true
};
var getUserAgent = /* @__PURE__ */ __name((headers) => {
  for (const [header, value] of Object.entries(headers)) {
    if (header.toLowerCase() === "user-agent") {
      return value;
    }
  }
  return void 0;
}, "getUserAgent");
var getBrowser = /* @__PURE__ */ __name((userAgent) => {
  if (!userAgent) {
    return;
  }
  let browser;
  if (userAgent.includes("Firefox")) {
    browser = "firefox";
  } else if (userAgent.includes("Chrome")) {
    browser = "chrome";
  } else {
    browser = "safari";
  }
  return browser;
}, "getBrowser");
function tlsHook(options) {
  const { https: https4 } = options;
  if (https4.ciphers || https4.signatureAlgorithms || https4.minVersion || https4.maxVersion) {
    return;
  }
  const browser = getBrowser(getUserAgent(options.headers)) ?? "firefox";
  https4.ciphers = knownCiphers[browser];
  https4.signatureAlgorithms = sigalgs[browser];
  https4.ecdhCurve = ecdhCurve[browser];
  https4.minVersion = minVersion[browser];
  https4.maxVersion = maxVersion[browser];
  options._unixOptions = {
    // @ts-expect-error Private use
    ...options._unixOptions,
    secureOptions: secureOptions[browser],
    requestOCSP: requestOCSP[browser]
  };
}
__name(tlsHook, "tlsHook");

// src/index.ts
var handlers = [
  fixDecompress
];
var beforeRequest = [
  insecureParserHook,
  sessionDataHook,
  http2Hook,
  proxyHook,
  browserHeadersHook,
  tlsHook
];
var init2 = [
  optionsValidationHandler,
  customOptionsHook
];
var beforeRedirect = [
  refererHook
];
var gotScraping = got.extend({
  handlers,
  mutableDefaults: true,
  // Most of the new browsers use HTTP/2
  http2: true,
  https: {
    // In contrast to browsers, we don't usually do login operations.
    // We want the content.
    rejectUnauthorized: false
  },
  // Don't fail on 404
  throwHttpErrors: false,
  timeout: { request: 6e4 },
  retry: { limit: 0 },
  headers: {
    "user-agent": void 0
  },
  context: {
    headerGenerator: new HeaderGenerator(),
    useHeaderGenerator: true,
    insecureHTTPParser: true
  },
  agent: {
    http: new TransformHeadersAgent(import_node_http5.default.globalAgent),
    https: new TransformHeadersAgent(import_node_https3.default.globalAgent)
  },
  hooks: {
    init: init2,
    beforeRequest,
    beforeRedirect
  }
});
var setupDecodeURI = /* @__PURE__ */ __name(() => {
  const { set } = Object.getOwnPropertyDescriptor(Options.prototype, "url");
  Object.defineProperty(Options.prototype, "url", {
    set(value) {
      const originalDecodeURI = global.decodeURI;
      global.decodeURI = (str) => str;
      try {
        return set.call(this, value);
      } finally {
        global.decodeURI = originalDecodeURI;
      }
    }
  });
}, "setupDecodeURI");
setupDecodeURI();
var hooks = {
  init: init2,
  beforeRequest,
  beforeRedirect,
  fixDecompress,
  insecureParserHook,
  sessionDataHook,
  http2Hook,
  proxyHook,
  browserHeadersHook,
  tlsHook,
  optionsValidationHandler,
  customOptionsHook,
  refererHook
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AbortError,
  CacheError,
  CancelError,
  HTTPError,
  MaxRedirectsError,
  Options,
  ParseError,
  ReadError,
  RequestError,
  RetryError,
  TimeoutError,
  TransformHeadersAgent,
  UploadError,
  calculateRetryDelay,
  create,
  generateRequestId,
  getAgents,
  got,
  gotScraping,
  hooks,
  isResponseOk,
  parseBody,
  parseLinkHeader,
  publishError,
  publishRedirect,
  publishRequestCreate,
  publishRequestStart,
  publishResponseEnd,
  publishResponseStart,
  publishRetry
});
