import { apiCall } from "./api";

export interface RawProduct {
  id: number;
  title: string;
  description: string;
  price: number;
  category: string;
  thumbnail?: string;
  images?: string[];
  brand?: string;
  rating?: number;
  stock?: number;
}

export interface RawRandomUser {
  id: number;
  login?: { username?: string; uuid?: string };
  name?: { first?: string; last?: string };
  email?: string;
  picture?: { large?: string; medium?: string; thumbnail?: string };
  location?: any;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  price: number;
  category: string;
  rating: number;
  instructor: {
    id: string;
    name: string;
    avatar: string;
    email: string;
  };
}

function normalizeProduct(p: RawProduct): {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  price: number;
  category: string;
  rating: number;
} {
  return {
    id: String(p.id),
    title: p.title,
    description: p.description,
    thumbnail: p.thumbnail || p.images?.[0] || "",
    price: p.price ?? 0,
    category: p.category ?? "General",
    rating: p.rating ?? 4.5,
  };
}

function normalizeInstructor(u: RawRandomUser) {
  const first = u.name?.first ?? "";
  const last = u.name?.last ?? "";
  const name = `${first} ${last}`.trim() || u.login?.username || "Instructor";
  return {
    id: String(u.id ?? u.login?.uuid ?? Math.random()),
    name,
    avatar: u.picture?.large ?? u.picture?.medium ?? "",
    email: u.email ?? "",
  };
}

export async function fetchCourses(page = 1, limit = 20) {
  const [productsRes, usersRes] = await Promise.all([
    apiCall<any>({
      url: "/api/v1/public/randomproducts",
      method: "GET",
      params: { page, limit },
      useAuth: false,
    }),
    apiCall<any>({
      url: "/api/v1/public/randomusers",
      method: "GET",
      params: { page: 1, limit: 20 },
      useAuth: false,
    }),
  ]);

  if (!productsRes.success) {
    return { success: false as const, courses: [], error: productsRes.error };
  }

  const productsPayload =
    productsRes.data?.data?.data ?? productsRes.data?.data ?? productsRes.data;
  const products: RawProduct[] = Array.isArray(productsPayload)
    ? productsPayload
    : (productsPayload?.products ?? productsPayload ?? []);

  const usersPayload =
    usersRes.data?.data?.data ?? usersRes.data?.data ?? usersRes.data;
  const users: RawRandomUser[] = Array.isArray(usersPayload)
    ? usersPayload
    : (usersPayload?.users ?? usersPayload ?? []);

  const instructors = users.map(normalizeInstructor);
  const fallbackInstructor = {
    id: "default",
    name: "LMS Instructor",
    avatar: "",
    email: "instructor@lms.app",
  };

  const courses: Course[] = products.map((p, idx) => {
    const base = normalizeProduct(p);
    const instructor = instructors[idx % Math.max(instructors.length, 1)] ?? fallbackInstructor;
    return { ...base, instructor };
  });

  return { success: true as const, courses, error: null };
}
