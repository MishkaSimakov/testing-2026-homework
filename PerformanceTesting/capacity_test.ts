import {Options} from "k6/options";
import http from "k6/http";
import {check, group} from 'k6';
import {BASE_URL} from "./config.ts";
import {getHeaders, getJsonField, getRandomPizzaParameters, getRandomPizzaRating} from "./helpers.ts";

const httpDurationThreshold = ['p(95)<150', 'p(99)<300'];

const LEVELS = [12, 24, 48, 96];

function stepStages(scale: number) {
    const stages = [];

    for (const level of LEVELS) {
        stages.push({duration: '15s', target: level * scale});
        stages.push({duration: '1m', target: level * scale});
    }

    return stages;
}

export const options: Options = {
    scenarios: {
        readers: {
            executor: 'ramping-arrival-rate',
            exec: 'read',
            startRate: 0,
            timeUnit: '1s',
            preAllocatedVUs: 25,
            maxVUs: 200,
            stages: stepStages(1),
        },
        writers: {
            executor: 'ramping-arrival-rate',
            exec: 'write',
            startRate: 0,
            timeUnit: '1s',
            preAllocatedVUs: 25,
            maxVUs: 200,
            stages: stepStages(0.25),
        },
    },
    thresholds: {
        http_req_duration: httpDurationThreshold,
        http_req_failed: ['rate<0.01'],
        checks: ['rate>0.99'],
        'http_req_duration{name:GET /api/quotes}': httpDurationThreshold,
        'http_req_duration{name:GET /api/ratings}': httpDurationThreshold,
        'http_req_duration{name:POST /api/pizza}': httpDurationThreshold,
        'http_req_duration{name:POST /api/ratings}': httpDurationThreshold,
    },
};

type SetupData = {
    token: string
};

export function setup(): SetupData {
    const username = (new Date().getTime()).toString();
    const password = "123";

    const registerRes = http.post(
        `${BASE_URL}/api/users`,
        JSON.stringify({username, password})
    );

    check(registerRes, {
        "register successful": (res) => res.status == 201,
    });

    const loginRes = http.post(
        `${BASE_URL}/api/users/token/login`,
        JSON.stringify({username, password})
    );

    check(loginRes, {
        "login successful": (res) => res.status == 200,
        "login returns object with token": (res) => typeof getJsonField(res, "token") === "string",
    });

    return {token: getJsonField(loginRes, "token") as string};
}

export function read(data: SetupData) {
    group('read: quotes', () => {
        const res = http.get(
            `${BASE_URL}/api/quotes`,
            {tags: {name: "GET /api/quotes"}}
        );

        check(res, {
            "status is 200": (r) => r.status === 200,
            "response has quotes": (r) => {
                const quotes = getJsonField(res, "quotes");

                return Array.isArray(quotes) && quotes.length > 0;
            }
        });
    });

    group('read: ratings', () => {
        const res = http.get(
            `${BASE_URL}/api/ratings`,
            {
                ...getHeaders(data.token),
                tags: {name: "GET /api/ratings"}
            }
        );

        check(res, {
            "status is 200": (r) => r.status === 200,
            "response has ratings": (r) => {
                const ratings = getJsonField(r, "ratings");

                if (!Array.isArray(ratings)) {
                    return false;
                }

                return ratings.every(rating => {
                    return Number.isInteger(rating.id)
                        && Number.isInteger(rating.stars)
                        && Number.isInteger(rating.pizza_id);
                })
            }
        });
    });
}

export function write(data: SetupData) {
    let pizzaId: number | undefined;

    group('write: pizza', () => {
        const res = http.post(
            `${BASE_URL}/api/pizza`,
            JSON.stringify(getRandomPizzaParameters()),
            {...getHeaders(data.token), tags: {name: "POST /api/pizza"}}
        );

        check(res, {
            "status is 200": (r) => r.status === 200,
            "response has valid id": (r) => {
                const pizza = getJsonField(r, "pizza");

                if (!pizza || typeof pizza !== "object" || !("id" in pizza)) {
                    return false;
                }

                return Number.isInteger(pizza.id);
            }
        });

        pizzaId = getJsonField(res, "pizza")?.id as number;
    });

    if (pizzaId === undefined) {
        return;
    }

    group('write: rating', () => {
        const rating = getRandomPizzaRating(pizzaId!);

        const res = http.post(
            `${BASE_URL}/api/ratings`,
            JSON.stringify(rating),
            {...getHeaders(data.token), tags: {name: "POST /api/ratings"}}
        );

        check(res, {
            "status is 201": (r) => r.status === 201,
            "response has valid id": (r) => {
                return Number.isInteger(getJsonField(r, "id"));
            },
            "response has valid pizza id": (r) => {
                return getJsonField(r, "pizza_id") == pizzaId;
            },
            "response has valid rating": (r) => {
                return getJsonField(r, "stars") == rating.stars;
            },
        });
    });
}