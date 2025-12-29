import { signIn, signOut, useSession } from 'next-auth/react';
import Head from 'next/head';

export default function Home() {
  const { data: session } = useSession();

  return (
    <>
      <Head>
        <title>Teen Opportunities</title>
      </Head>
      <main style={{ padding: 24, fontFamily: 'Arial, sans-serif' }}>
        <h1>Teen Opportunities — Discover, Build, Grow</h1>
        {!session && (
          <>
            <p>Sign in to get personalized opportunities and resume help.</p>
            <button onClick={() => signIn('google')}>Sign in with Google</button>
          </>
        )}

        {session && (
          <>
            <p>Signed in as {session.user?.email}</p>
            <button onClick={() => signOut()}>Sign out</button>
          </>
        )}
      </main>
    </>
  );
}
