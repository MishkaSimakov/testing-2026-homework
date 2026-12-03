import {check} from 'k6';
import http from 'k6/http';
import {BASE_URL} from "./config.ts";

export default function () {
    let res = http.get(`${BASE_URL}/api/quotes`);

    check(res, {
        "status is 200": (r) => r.status === 200,
        "body has quotes": (r) => {
            const body = r.json();

            if (!body || typeof body !== "object") {
                return false;
            }

            if (!("quotes" in body)) {
                return false;
            }

            if (!Array.isArray(body.quotes)) {
                return false;
            }

            return body.quotes.length > 0;
        }
    });
}
