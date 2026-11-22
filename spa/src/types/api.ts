export interface Teacher {
  id?: string;
  fullName: string;
  bio?: string;
}

export interface CourseRating {
  count: number;
  average: number | null;
}

export interface Lesson {
  id: string;
  title: string;
  duration?: string;
  orderNum?: number;
}

export interface Module {
  id: string;
  title: string;
  orderNum?: number;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  title: string;
  description: string;
  track: number; // 0 = Development, 1 = Design
  teacher?: Teacher | null;
  modulesCount?: number;
  lessonsCount?: number;
  studentsCount?: number;
  rating?: CourseRating;
  createdAt?: string;
  modules?: Module[];
  reviews?: Review[];
}

export interface Review {
  id: string | number;
  rating: number;
  text: string;
  author: string;
  course?: { id: string; title: string } | null;
  createdAt?: string;
}

export interface Contacts {
  name: string;
  email: string;
  phone: string;
  address: string;
  hours: string;
}

export interface CaptchaData {
  token: string;
  question: string;
}

export interface ApplicationPayload {
  name: string;
  email: string;
  phone?: string;
  message?: string;
  courseId?: string | null;
  captchaToken: string;
  captchaAnswer: string | number;
}

export interface ApplicationResponse {
  ok: boolean;
  error?: string;
  message?: string;
}

export interface CertificateVerification {
  valid: boolean;
  student?: string;
  course?: string;
  issuedAt?: string;
  error?: string;
}
