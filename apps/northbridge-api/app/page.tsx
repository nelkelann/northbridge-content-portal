export default function Home() {
  return (
    <main>
      <h1>Northbridge API layer (mock)</h1>
      <p>
        Stand-in for the customer-owned API in Northbridge&apos;s AWS account. Every
        endpoint except <code>/api/health</code> requires a bearer token. Restricted
        fields are stripped here, before anything reaches the portal or the model.
      </p>
    </main>
  );
}
