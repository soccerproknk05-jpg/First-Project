import React from 'react';
import { signIn, signOut, useSession } from 'next-auth/react';

export function Header() {
  const { data: session } = useSession();

  return (
    <header style={{ display: 'flex', justifyContent: 'space-between', padding: 12 }}>
      <div>
        <strong>Teen Opportunities</strong>
      </div>
      <div>
        {!session ? (
          <button onClick={() => signIn('google')}>Sign in</button>
        ) : (
          <>
            <span style={{ marginRight: 8 }}>{session.user?.name}</span>
            <button onClick={() => signOut()}>Sign out</button>
          </>
        )}
      </div>
    </header>
  );
}
