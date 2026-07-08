const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";

export class ApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

function getToken(): string | null {
    return localStorage.getItem("bd_voting_token");
}

interface RequestOptions {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    isFormData?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const token = getToken();
    const headers: Record<string, string> = {};

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    let body: BodyInit | undefined;

    if (options.body !== undefined) {
        if (options.isFormData) {
            body = options.body as FormData;
        } else {
            headers["Content-Type"] = "application/json";
            body = JSON.stringify(options.body);
        }
    }

    const response = await fetch(`${API_URL}${path}`, {
        method: options.method ?? "GET",
        headers,
        body,
    });

    const isJson = response.headers.get("content-type")?.includes("application/json");
    const data = isJson ? await response.json() : null;

    if (!response.ok) {
        const message = (data && typeof data === "object" && "error" in data)
            ? String((data as { error: unknown }).error)
            : `Error ${response.status}`;
        throw new ApiError(message, response.status);
    }

    return data as T;
}
