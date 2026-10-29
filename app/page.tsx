"use client";

import Image from "next/image";
import { FormEvent, KeyboardEvent, useRef, useState } from "react";

type IconName =
  | "home"
  | "search"
  | "explore"
  | "reels"
  | "messages"
  | "heart"
  | "create"
  | "menu"
  | "more"
  | "comment"
  | "send"
  | "bookmark"
  | "arrow"
  | "close"
  | "image"
  | "smile";

type Post = {
  id: number;
  user: string;
  name: string;
  avatar: string;
  location: string;
  image: string;
  caption: string;
  likes: number;
  time: string;
  liked: boolean;
  saved: boolean;
  comments: string[];
};

const image = (id: string, width = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

const initialPosts: Post[] = [
  {
    id: 1,
    user: "olivia.parker",
    name: "Olivia Parker",
    avatar: image("photo-1534528741775-53994a69daeb", 100),
    location: "Big Sur, California",
    image: image("photo-1470770841072-f978cf4d019e", 1100),
    caption: "Somewhere between the mountains and the sea. I think I’ll stay a little longer. 🌿",
    likes: 2486,
    time: "2 hours ago",
    liked: false,
    saved: false,
    comments: ["This view is everything 😍", "Adding this to my list!"],
  },
  {
    id: 2,
    user: "the.weekend.edit",
    name: "The Weekend Edit",
    avatar: image("photo-1524504388940-b1c1722653e1", 100),
    location: "Copenhagen, Denmark",
    image: image("photo-1516483638261-f4dbaf036963", 1100),
    caption: "A slow morning, a good coffee, and nowhere else to be. ☕️",
    likes: 1204,
    time: "5 hours ago",
    liked: false,
    saved: false,
    comments: ["The colors here ✨"],
  },
  {
    id: 3,
    user: "marcus.lee",
    name: "Marcus Lee",
    avatar: image("photo-1500648767791-00dcc994a43e", 100),
    location: "Joshua Tree, California",
    image: image("photo-1500530855697-b586d89ba3ee", 1100),
    caption: "Desert days and golden hour haze. 🌞",
    likes: 987,
    time: "1 day ago",
    liked: false,
    saved: false,
    comments: [],
  },
];

const stories = [
  { user: "Your story", avatar: image("photo-1534528741775-53994a69daeb", 120), own: true },
  { user: "maya.chen", avatar: image("photo-1524504388940-b1c1722653e1", 120) },
  { user: "noah.williams", avatar: image("photo-1500648767791-00dcc994a43e", 120) },
  { user: "sophia.r", avatar: image("photo-1531123897727-8f129e1688ce", 120) },
  { user: "james.co", avatar: image("photo-1506794778202-cad84cf45f1d", 120) },
  { user: "ella.morgan", avatar: image("photo-1544005313-94ddf0286df2", 120) },
  { user: "leo.taylor", avatar: image("photo-1507003211169-0a1dd7228f2d", 120) },
];

const suggestions = [
  { user: "sarah.mitchell", name: "Sarah Mitchell", avatar: image("photo-1544005313-94ddf0286df2", 100) },
  { user: "alexandra.rose", name: "Alexandra Rose", avatar: image("photo-1531123897727-8f129e1688ce", 100) },
  { user: "danielkim", name: "Daniel Kim", avatar: image("photo-1506794778202-cad84cf45f1d", 100) },
  { user: "charlotte.b", name: "Charlotte Brown", avatar: image("photo-1524250502761-1ac6f2e30d43", 100) },
];

function Icon({
  name,
  size = 24,
  filled = false,
}: {
  name: IconName;
  size?: number;
  filled?: boolean;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  const paths: Record<IconName, React.ReactNode> = {
    home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    explore: <><path d="m21 3-7.5 18-3.2-7.3L3 10.5z" /><path d="m10.3 13.7 5.2-5.2" /></>,
    reels: <><rect x="3" y="3" width="18" height="18" rx="5" /><path d="m10 8 6 4-6 4z" /><path d="m8 3 4 5m4-5 4 5" /></>,
    messages: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" /></>,
    heart: <><path d="M20.8 8.8c0 4.2-8.8 10-8.8 10S3.2 13 3.2 8.8A4.5 4.5 0 0 1 12 6.7a4.5 4.5 0 0 1 8.8 2.1Z" fill={filled ? "currentColor" : "none"} /></>,
    create: <><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M12 8v8m-4-4h8" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    more: <><circle cx="5" cy="12" r="1" fill="currentColor" /><circle cx="12" cy="12" r="1" fill="currentColor" /><circle cx="19" cy="12" r="1" fill="currentColor" /></>,
    comment: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
    bookmark: <><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4z" fill={filled ? "currentColor" : "none"} /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    smile: <><circle cx="12" cy="12" r="9" /><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" /></>,
  };

  return <svg {...common}>{paths[name]}</svg>;
}

function Avatar({
  src,
  name,
  size = "medium",
  ring = false,
}: {
  src: string;
  name: string;
  size?: "small" | "medium" | "large";
  ring?: boolean;
}) {
  const dimensions = size === "large" ? 60 : size === "small" ? 36 : 44;

  return (
    <span className={`avatar avatar-${size}${ring ? " avatar-ring" : ""}`}>
      <Image src={src} alt={name} width={dimensions} height={dimensions} unoptimized />
    </span>
  );
}

export default function Home() {
  const [posts, setPosts] = useState(initialPosts);
  const [following, setFollowing] = useState<string[]>([]);
  const [activeNav, setActiveNav] = useState("Home");
  const [openPanel, setOpenPanel] = useState<"search" | "notifications" | "create" | "messages" | null>(null);
  const [storyIndex, setStoryIndex] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [newCaption, setNewCaption] = useState("");
  const [newImage, setNewImage] = useState("");
  const [commentDrafts, setCommentDrafts] = useState<Record<number, string>>({});
  const commentRefs = useRef<Record<number, HTMLInputElement | null>>({});

  const toggleFollow = (user: string) => {
    setFollowing((current) =>
      current.includes(user) ? current.filter((name) => name !== user) : [...current, user],
    );
  };

  const togglePost = (id: number, field: "liked" | "saved") => {
    setPosts((current) =>
      current.map((post) => (post.id === id ? { ...post, [field]: !post[field] } : post)),
    );
  };

  const addComment = (event: FormEvent<HTMLFormElement>, postId: number) => {
    event.preventDefault();
    const text = commentDrafts[postId]?.trim();
    if (!text) return;
    setPosts((current) =>
      current.map((post) =>
        post.id === postId ? { ...post, comments: [...post.comments, text] } : post,
      ),
    );
    setCommentDrafts((current) => ({ ...current, [postId]: "" }));
  };

  const submitPost = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newImage.trim()) return;
    const newPost: Post = {
      id: Date.now(),
      user: "harper.lane",
      name: "Harper Lane",
      avatar: image("photo-1534528741775-53994a69daeb", 100),
      location: "Somewhere beautiful",
      image: newImage.trim(),
      caption: newCaption.trim(),
      likes: 0,
      time: "just now",
      liked: false,
      saved: false,
      comments: [],
    };
    setPosts((current) => [newPost, ...current]);
    setNewCaption("");
    setNewImage("");
    setOpenPanel(null);
    setActiveNav("Home");
  };

  const handleCommentKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.currentTarget.form?.requestSubmit();
    }
  };

  const chooseNav = (label: string) => {
    setActiveNav(label);
    if (label === "Create") {
      setOpenPanel("create");
    } else if (label === "Search") {
      setOpenPanel("search");
    } else if (label === "Notifications") {
      setOpenPanel(openPanel === "notifications" ? null : "notifications");
    } else if (label === "Messages") {
      setOpenPanel(openPanel === "messages" ? null : "messages");
    } else {
      setOpenPanel(null);
    }
  };

  const goToComments = (id: number) => {
    commentRefs.current[id]?.focus();
  };

  const filteredSuggestions = suggestions.filter((person) =>
    `${person.user} ${person.name}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="wordmark" href="#" onClick={() => chooseNav("Home")} aria-label="Luma home">
          luma<span>•</span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          {[
            ["Home", "home"],
            ["Search", "search"],
            ["Explore", "explore"],
            ["Reels", "reels"],
            ["Messages", "messages"],
            ["Notifications", "heart"],
          ].map(([label, icon]) => (
            <button
              className={`nav-link${activeNav === label ? " nav-active" : ""}`}
              key={label}
              onClick={() => chooseNav(label)}
              type="button"
            >
              <span className="nav-icon"><Icon name={icon as IconName} filled={label === "Notifications" && openPanel === "notifications"} /></span>
              <span>{label}</span>
              {label === "Messages" && <span className="message-badge">2</span>}
            </button>
          ))}
          <button className="nav-link" onClick={() => chooseNav("Create")} type="button">
            <span className="nav-icon"><Icon name="create" /></span><span>Create</span>
          </button>
          <button className="nav-link profile-nav" onClick={() => chooseNav("Profile")} type="button">
            <Avatar src={image("photo-1534528741775-53994a69daeb", 100)} name="Harper Lane" size="small" />
            <span>Profile</span>
          </button>
        </nav>
        <button className="nav-link more-link" onClick={() => setActiveNav(activeNav === "More" ? "Home" : "More")} type="button">
          <span className="nav-icon"><Icon name="menu" /></span><span>More</span>
        </button>
        <div className="sidebar-footer">Made for moments <span>✳</span></div>
      </aside>

      <section className="main-column" aria-label="Your feed">
        <header className="mobile-header">
          <a className="wordmark" href="#" onClick={() => chooseNav("Home")}>luma<span>•</span></a>
          <div className="mobile-actions">
            <button aria-label="Notifications" onClick={() => chooseNav("Notifications")} type="button"><Icon name="heart" /></button>
            <button aria-label="Create post" onClick={() => chooseNav("Create")} type="button"><Icon name="create" /></button>
          </div>
        </header>

        <div className="stories-section">
          <div className="stories-track" aria-label="Stories">
            {stories.map((story, index) => (
              <button
                className="story"
                key={story.user}
                onClick={() => setStoryIndex(index)}
                type="button"
                aria-label={`${story.own ? "Add to" : "View"} ${story.user}'s story`}
              >
                <span className={`story-avatar-wrap${story.own ? " own-story" : ""}`}>
                  <Avatar src={story.avatar} name={story.user} size="large" ring={!story.own} />
                  {story.own && <span className="story-add">+</span>}
                </span>
                <span className="story-name">{story.user}</span>
              </button>
            ))}
          </div>
          <button
            className="story-next"
            type="button"
            aria-label="View first story"
            onClick={() => setStoryIndex(1)}
          >
            <Icon name="arrow" size={16} />
          </button>
        </div>

        <div className="feed">
          {posts.map((post) => (
            <article className="post-card" key={post.id}>
              <div className="post-header">
                <Avatar src={post.avatar} name={post.name} size="small" ring />
                <div className="post-author">
                  <div className="author-line"><button type="button" className="username">{post.user}</button><span className="post-dot">·</span><span className="post-time">{post.time}</span></div>
                  <span className="post-location">{post.location}</span>
                </div>
                <button className="icon-button post-more" aria-label={`More options for ${post.user}'s post`} type="button"><Icon name="more" /></button>
              </div>

              <button
                className="post-photo"
                type="button"
                style={{ backgroundImage: `url("${post.image}")` }}
                aria-label={`Photo shared by ${post.user}. Double tap to like.`}
                onDoubleClick={() => {
                  if (!post.liked) togglePost(post.id, "liked");
                }}
              />

              <div className="post-actions">
                <div className="post-actions-left">
                  <button className={`icon-button like-button${post.liked ? " is-liked" : ""}`} onClick={() => togglePost(post.id, "liked")} aria-label={post.liked ? "Unlike post" : "Like post"} type="button"><Icon name="heart" filled={post.liked} /></button>
                  <button className="icon-button" onClick={() => goToComments(post.id)} aria-label="Comment on post" type="button"><Icon name="comment" /></button>
                  <button className="icon-button" aria-label="Share post" type="button"><Icon name="send" /></button>
                </div>
                <button className={`icon-button${post.saved ? " is-saved" : ""}`} onClick={() => togglePost(post.id, "saved")} aria-label={post.saved ? "Remove saved post" : "Save post"} type="button"><Icon name="bookmark" filled={post.saved} /></button>
              </div>
              <div className="post-details">
                <p className="like-count">{(post.likes + (post.liked ? 1 : 0)).toLocaleString()} likes</p>
                <p className="caption"><strong>{post.user}</strong> {post.caption}</p>
                {post.comments.length > 0 && (
                  <button className="view-comments" type="button" onClick={() => goToComments(post.id)}>
                    View all {post.comments.length} comments
                  </button>
                )}
                {post.comments.slice(-2).map((comment, index) => (
                  <p className="comment-line" key={`${post.id}-${index}`}><strong>{index === post.comments.length - 1 ? "you" : "friend"}</strong> {comment}</p>
                ))}
                <form className="comment-form" onSubmit={(event) => addComment(event, post.id)}>
                  <input
                    ref={(element) => { commentRefs.current[post.id] = element; }}
                    aria-label={`Add a comment to ${post.user}'s post`}
                    placeholder="Add a comment..."
                    value={commentDrafts[post.id] ?? ""}
                    onChange={(event) => setCommentDrafts((current) => ({ ...current, [post.id]: event.target.value }))}
                    onKeyDown={handleCommentKey}
                  />
                  {commentDrafts[post.id]?.trim() && <button className="post-comment" type="submit">Post</button>}
                </form>
              </div>
            </article>
          ))}
          <div className="feed-end"><span>✳</span><p>You’re all caught up</p><small>You’ve seen all new posts</small></div>
        </div>
      </section>

      <aside className="right-rail">
        <div className="profile-switch">
          <Avatar src={image("photo-1534528741775-53994a69daeb", 100)} name="Harper Lane" size="medium" />
          <div className="profile-copy"><strong>harper.lane</strong><span>Harper Lane</span></div>
          <button type="button" className="link-button" onClick={() => setActiveNav("Profile")}>Switch</button>
        </div>

        <div className="suggestions-heading"><span>Suggested for you</span><button type="button" onClick={() => setActiveNav("Explore")}>See all</button></div>
        <div className="suggestions-list">
          {suggestions.map((person) => {
            const isFollowing = following.includes(person.user);
            return (
              <div className="suggestion" key={person.user}>
                <Avatar src={person.avatar} name={person.name} size="small" />
                <div className="suggestion-copy"><strong>{person.user}</strong><span>{isFollowing ? "Following" : "Suggested for you"}</span></div>
                <button className={`link-button${isFollowing ? " following-button" : ""}`} onClick={() => toggleFollow(person.user)} type="button">{isFollowing ? "Following" : "Follow"}</button>
              </div>
            );
          })}
        </div>
        <div className="right-footer">
          <p>About · Help · Press · API · Jobs · Privacy · Terms · Locations · Language</p>
          <span>© 2025 LUMA FROM THE INTERNET</span>
        </div>
      </aside>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        <button className={activeNav === "Home" ? "mobile-active" : ""} type="button" aria-label="Home" onClick={() => chooseNav("Home")}><Icon name="home" /></button>
        <button className={activeNav === "Explore" ? "mobile-active" : ""} type="button" aria-label="Explore" onClick={() => chooseNav("Explore")}><Icon name="explore" /></button>
        <button type="button" aria-label="Reels" onClick={() => chooseNav("Reels")}><Icon name="reels" /></button>
        <button type="button" aria-label="Messages" onClick={() => chooseNav("Messages")}><Icon name="messages" /></button>
        <button type="button" aria-label="Profile" onClick={() => chooseNav("Profile")}><Avatar src={image("photo-1534528741775-53994a69daeb", 100)} name="Harper Lane" size="small" /></button>
      </nav>

      {openPanel && (
        <div className={`floating-panel panel-${openPanel}`}>
          <div className="panel-heading">
            <h2>{openPanel === "search" ? "Search" : openPanel === "notifications" ? "Notifications" : openPanel === "messages" ? "Messages" : "Create new post"}</h2>
            <button className="icon-button" aria-label="Close panel" type="button" onClick={() => setOpenPanel(null)}><Icon name="close" size={20} /></button>
          </div>
          {openPanel === "search" && (
            <div className="search-content">
              <label className="search-input-wrap"><Icon name="search" size={18} /><input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search people" /></label>
              <div className="panel-subtitle">{search ? "Results" : "Suggested"}</div>
              {filteredSuggestions.map((person) => <div className="suggestion search-result" key={person.user}><Avatar src={person.avatar} name={person.name} size="small" /><div className="suggestion-copy"><strong>{person.user}</strong><span>{person.name}</span></div></div>)}
              {filteredSuggestions.length === 0 && <p className="empty-search">No accounts found. Try another name.</p>}
            </div>
          )}
          {openPanel === "notifications" && (
            <div className="notification-list">
              <div className="panel-subtitle">Today</div>
              <div className="notification"><Avatar src={suggestions[0].avatar} name={suggestions[0].name} size="small" ring /><p><strong>sarah.mitchell</strong> liked your photo. <span>2h</span></p><span className="notification-thumb" /></div>
              <div className="notification"><Avatar src={suggestions[1].avatar} name={suggestions[1].name} size="small" ring /><p><strong>alexandra.rose</strong> started following you. <span>5h</span></p><button className="follow-small" type="button" onClick={() => toggleFollow("alexandra.rose")}>{following.includes("alexandra.rose") ? "Following" : "Follow"}</button></div>
              <div className="panel-subtitle earlier-heading">Earlier</div>
              <div className="notification"><Avatar src={suggestions[2].avatar} name={suggestions[2].name} size="small" /><p><strong>danielkim</strong> and <strong>3 others</strong> liked your photo. <span>1d</span></p><span className="notification-thumb" /></div>
            </div>
          )}
          {openPanel === "messages" && (
            <div className="message-list">
              <div className="message-summary"><strong>Messages</strong><span>Requests</span></div>
              {suggestions.slice(0, 3).map((person, index) => <div className="message-row" key={person.user}><Avatar src={person.avatar} name={person.name} size="medium" /><div className="suggestion-copy"><strong>{person.name}</strong><span>{["Hey! Loved your latest post ✨", "Are we still on for coffee?", "Sent you a reel"][index]} · {index + 1}h</span></div></div>)}
              <p className="messages-note">Your messages are just between you and the people you choose.</p>
            </div>
          )}
          {openPanel === "create" && (
            <form className="create-form" onSubmit={submitPost}>
              <label className="field-label" htmlFor="post-image">Image URL</label>
              <input id="post-image" value={newImage} onChange={(event) => setNewImage(event.target.value)} placeholder="Paste an image URL" required type="url" />
              {newImage && <div className="image-preview" style={{ backgroundImage: `url("${newImage}")` }} aria-label="Post image preview" />}
              <label className="field-label" htmlFor="post-caption">Write a caption</label>
              <textarea id="post-caption" rows={3} value={newCaption} onChange={(event) => setNewCaption(event.target.value)} placeholder="Say something about this moment..." />
              <button className="share-button" type="submit" disabled={!newImage.trim()}>Share post</button>
            </form>
          )}
        </div>
      )}

      {storyIndex !== null && (
        <div className="story-overlay" role="presentation" onClick={() => setStoryIndex(null)}>
          <button className="story-close icon-button" aria-label="Close story" type="button" onClick={() => setStoryIndex(null)}><Icon name="close" size={26} /></button>
          {storyIndex > 0 && <button className="story-control story-previous" type="button" aria-label="Previous story" onClick={(event) => { event.stopPropagation(); setStoryIndex((storyIndex - 1 + stories.length) % stories.length); }}><Icon name="arrow" size={20} /></button>}
          <div className="story-viewer" onClick={(event) => event.stopPropagation()}>
            <div className="story-progress"><span /></div>
            <div className="story-viewer-header"><Avatar src={stories[storyIndex].avatar} name={stories[storyIndex].user} size="small" /><strong>{stories[storyIndex].user}</strong><span>8h</span><button className="icon-button" aria-label="Close story" type="button" onClick={() => setStoryIndex(null)}><Icon name="close" size={20} /></button></div>
            <div className="story-viewer-image" style={{ backgroundImage: `url("${image(["photo-1470770841072-f978cf4d019e", "photo-1500530855697-b586d89ba3ee", "photo-1516483638261-f4dbaf036963", "photo-1501785888041-af3ef285b470", "photo-1470252649378-9c29740c9fa8", "photo-1441974231531-c6227db76b6e", "photo-1472396961693-142e6e269027"][storyIndex % 7], 900)}")` }} />
            <div className="story-reply"><input placeholder="Reply to story..." aria-label="Reply to story" /><button aria-label="Send reply" type="button"><Icon name="send" size={20} /></button></div>
          </div>
          <button className="story-control story-next-control" type="button" aria-label="Next story" onClick={(event) => { event.stopPropagation(); setStoryIndex((storyIndex + 1) % stories.length); }}><Icon name="arrow" size={20} /></button>
        </div>
      )}
    </main>
  );
}
