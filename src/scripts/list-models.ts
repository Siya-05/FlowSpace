async function main() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  if (!apiKey) {
    throw new Error("Missing GOOGLE_GENERATIVE_AI_API_KEY");
  }

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models",
    {
      headers: {
        "x-goog-api-key": apiKey,
      },
    },
  );

  if (!response.ok) {
    throw new Error(`Model listing failed: ${response.status}`);
  }

  const result = await response.json();
  console.log(result.models);
}

main().catch(console.error);