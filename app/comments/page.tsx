// File: app/comments/page.tsx
import { neon } from "@neondatabase/serverless";

export default async function CommentsPage() {
  // ✅ Server Action to insert comment into Neon DB
  async function create(formData: FormData) {
    "use server";

    const sql = neon(process.env.DATABASE_URL!);
    const comment = formData.get("comment");

    if (!comment || typeof comment !== "string") {
      throw new Error("Comment cannot be empty");
    }

    await sql`INSERT INTO comments (comment) VALUES (${comment})`;
  }

  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-6">
      <form
        action={create}
        className="flex flex-col gap-4 w-full max-w-sm p-6 rounded-lg shadow bg-white"
      >
        <h1 className="text-xl font-semibold text-center text-gray-800">
          💬 Leave a comment
        </h1>

        <input
          type="text"
          name="comment"
          placeholder="Write a comment..."
          className="border rounded p-2"
          required
        />

        <button
          type="submit"
          className="bg-blue-600 text-white py-2 rounded hover:bg-blue-500"
        >
          Submit
        </button>
      </form>
    </main>
  );
}
