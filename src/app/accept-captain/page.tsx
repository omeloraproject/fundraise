import { auth, signIn } from '@/auth';
import { acceptCaptain } from '@/app/portal/invite/actions';
import { Button, Input } from '@omelora/sunrise';
export default async function Accept({searchParams}:{searchParams:Promise<{token?:string}>}){
 const {token}=await searchParams;if(!token||!/^[a-f0-9]{64}$/.test(token))return <p>Invalid invitation.</p>;
 const session=await auth();
 async function login(form:FormData){'use server';const email=String(form.get('email')||'').trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))throw new Error('Invalid email');await signIn('email',{email,redirectTo:'/accept-captain?token='+token});}
 return <main className="mx-auto max-w-md space-y-4 p-8"><h1 className="text-2xl font-semibold">Join your club on Fundraise</h1>{session?.user?.email?<form action={acceptCaptain}><p>Signed in as {session.user.email}</p><input type="hidden" name="token" value={token}/><Button type="submit">Accept invitation</Button></form>:<form action={login} className="space-y-4"><p>Enter the email your club leader invited.</p><Input name="email" type="email" required/><Button type="submit">Continue with email</Button></form>}</main>;
}
