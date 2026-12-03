export function getJsonField(response: any, field: string): any {
    try {
        const json = response.json();


        if (typeof json !== "object" || !(field in json)) {
            return null;
        }

        return json[field];
    } catch (e) {
        return null;
    }
}

export function getHeaders(token: string) {
    return {
        headers: {
            Authorization: `Token ${token}`
        }
    };
}

// Returns a uniformly random integer value in [a, b]
export function getRandomInteger(a: number, b: number): number {
    return Math.floor(Math.random() * (b - a + 1) + a);
}

// Returns a sampled value of Bernoulli random variable with p = 0.5
export function getRandomBool(): boolean {
    return Math.random() > 0.5;
}

export function getRandomPizzaParameters() {
    const toppingsA = getRandomInteger(2, 6);
    const toppingsB = getRandomInteger(2, 6);

    return {
        maxCaloriesPerSlice: getRandomInteger(400, 1200),
        mustBeVegetarian: getRandomBool(),
        minNumberOfToppings: Math.min(toppingsA, toppingsB),
        maxNumberOfToppings: Math.max(toppingsA, toppingsB),
    }
}

export function getRandomPizzaRating(pizzaId: number) {
    return {
        pizza_id: pizzaId,
        stars: getRandomInteger(1, 5),
    }
}
