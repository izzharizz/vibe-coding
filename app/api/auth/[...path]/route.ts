import { getAuth } from "@/lib/auth/server";

type Handler = ReturnType<ReturnType<typeof getAuth>["handler"]>["GET"];
export const GET: Handler = (...args) => getAuth().handler().GET(...args);
export const POST: Handler = (...args) => getAuth().handler().POST(...args);
export const PUT: Handler = (...args) => getAuth().handler().PUT(...args);
export const DELETE: Handler = (...args) => getAuth().handler().DELETE(...args);
export const PATCH: Handler = (...args) => getAuth().handler().PATCH(...args);
