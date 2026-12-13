import { redirect } from "next/navigation";
export default async function Legacy({searchParams}:{searchParams:Promise<{ref?:string}>}){const {ref}=await searchParams;redirect("/register"+(typeof ref==="string"&&/^[a-f0-9]{64}$/.test(ref)?"?ref="+ref:""));}
