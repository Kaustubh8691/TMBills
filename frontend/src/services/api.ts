import axios, { AxiosError, AxiosRequestConfig } from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

type ApiErrorBody = {
  message?: string;
  errorCode?: string;
};

export async function apiRequest<T>(
  path: string,
  config?: AxiosRequestConfig
): Promise<T> {
  try {
    const response = await apiClient.request<T>({
      url: path,
      ...config,
    });
    return response.data;
  } catch (error) {
    if (error instanceof AxiosError) {
      const body = error.response?.data as ApiErrorBody | undefined;
      const message =
        typeof body?.message === "string" ? body.message : error.message;
      throw new Error(message);
    }

    throw error;
  }
}
