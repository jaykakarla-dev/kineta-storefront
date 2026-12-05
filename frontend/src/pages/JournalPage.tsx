import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { api, type JournalPost } from "../api/client";

export function JournalPage() {
  const { slug } = useParams();
  const [posts, setPosts] = useState<JournalPost[]>([]);
  const [activePost, setActivePost] = useState<JournalPost | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    if (slug) {
      api
        .journalDetail(slug)
        .then((res) => {
          if (active) setActivePost(res.post);
        })
        .catch(() => {
          if (active) setActivePost(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      api
        .journal()
        .then((res) => {
          if (active) setPosts(res.posts);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 pt-32 pb-20">
        <div className="h-64 animate-pulse rounded-[24px] bg-sand" />
      </div>
    );
  }

  if (slug && activePost) {
    return (
      <article className="min-h-screen bg-cream pt-28 pb-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <Link
            to="/journal"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-black/55 hover:text-obsidian"
          >
            <ArrowLeft size={14} />
            Back to Kineta Journal
          </Link>

          <div className="mt-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-widest text-cobalt">
            <span>{activePost.category}</span>
            <span>·</span>
            <span>{activePost.readTime}</span>
            <span>·</span>
            <span className="text-black/50">{activePost.publishedDate}</span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-semibold text-obsidian sm:text-5xl">
            {activePost.title}
          </h1>
          <p className="mt-4 text-lg text-black/65">{activePost.excerpt}</p>

          <div className="mt-8 overflow-hidden rounded-[22px] bg-sand">
            <img
              src={activePost.coverImage}
              alt={activePost.title}
              className="aspect-[16/9] w-full object-cover"
            />
          </div>

          <div className="mt-10 space-y-5 text-base leading-relaxed text-black/80">
            {activePost.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="min-h-screen bg-cream pt-28 pb-20">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
        <div className="border-b border-black/15 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cobalt">
            STUDIO DISPATCHES
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-obsidian sm:text-5xl">
            The Kineta Journal
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-black/65 sm:text-base">
            Field notes on CNC alloy patina, cordless optical engineering, acoustic detents, and
            calm desk ergonomics.
          </p>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post.id}
              to={`/journal/${post.slug}`}
              className="group flex flex-col overflow-hidden rounded-[20px] border border-black/10 bg-white transition hover:shadow-xl"
            >
              <div className="aspect-[16/10] overflow-hidden bg-sand">
                <img
                  src={post.coverImage}
                  alt={post.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex justify-between text-[11px] font-semibold uppercase tracking-wider text-black/50">
                    <span>{post.category}</span>
                    <span>{post.readTime}</span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-semibold text-obsidian group-hover:text-cobalt">
                    {post.title}
                  </h2>
                  <p className="mt-2 text-sm text-black/65">{post.excerpt}</p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-cobalt">
                  Read Essay <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
