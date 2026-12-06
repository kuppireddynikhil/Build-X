export type Student = {
  id: string;
  handle: string;
  name: string;
  department: string;
  year: string;
  skills: string[];
  followers: number;
  following: number;
  projects: number;
};

export type ConnectionRequest = {
  studentId: string;
  requestedAt: string;
};

export type MockConnectionStatus = "none" | "outgoing-pending" | "incoming-pending" | "connected";

export type MockPublishedProject = {
  id: string;
  title: string;
  tagline: string;
  status: "published" | "featured";
};

export type MockStudentProfile = {
  introduction: string;
  college: string;
  location: string;
  interests: string[];
  connectionStatus: MockConnectionStatus;
  publishedProjects: MockPublishedProject[];
};

const college = "Sri Venkateswara College of Engineering";

export const MOCK_STUDENTS: Student[] = [
  {
    id: "arjun-01",
    handle: "arjun-01",
    name: "Arjun Ramesh",
    department: "Information Technology",
    year: "3rd year",
    skills: ["React", "TypeScript", "Next.js"],
    followers: 128,
    following: 64,
    projects: 4,
  },
  {
    id: "kavya-02",
    handle: "kavya-02",
    name: "Kavya Srinivasan",
    department: "Electronics and Communication Engineering",
    year: "2nd year",
    skills: ["Python", "Machine Learning", "Computer Vision"],
    followers: 96,
    following: 52,
    projects: 3,
  },
  {
    id: "vikram-03",
    handle: "vikram-03",
    name: "Vikram Prakash",
    department: "Electrical and Electronics Engineering",
    year: "1st year",
    skills: ["Embedded C", "IoT", "Robotics"],
    followers: 74,
    following: 38,
    projects: 5,
  },
  {
    id: "sneha-04",
    handle: "sneha-04",
    name: "Sneha Subramanian",
    department: "Mechanical Engineering",
    year: "Final year",
    skills: ["UI/UX", "Flutter", "Prototyping"],
    followers: 153,
    following: 81,
    projects: 6,
  },
  {
    id: "varun-11",
    handle: "varun-11",
    name: "Varun Ramesh",
    department: "Artificial Intelligence and Data Science",
    year: "1st year",
    skills: ["Python", "Machine Learning", "Postgres"],
    followers: 112,
    following: 59,
    projects: 4,
  },
  {
    id: "lakshmi-06",
    handle: "lakshmi-06",
    name: "Lakshmi Mohan",
    department: "Computer Science and Engineering",
    year: "2nd year",
    skills: ["TypeScript", "Cloud", "Next.js"],
    followers: 89,
    following: 47,
    projects: 3,
  },
  {
    id: "nikhil-07",
    handle: "nikhil-07",
    name: "Nikhil Chandran",
    department: "Information Technology",
    year: "1st year",
    skills: ["Android", "Flutter", "Firebase"],
    followers: 67,
    following: 42,
    projects: 2,
  },
  {
    id: "pooja-08",
    handle: "pooja-08",
    name: "Pooja Raghavan",
    department: "Electronics and Communication Engineering",
    year: "Final year",
    skills: ["IoT", "Embedded C", "Python"],
    followers: 141,
    following: 73,
    projects: 5,
  },
  {
    id: "siddharth-09",
    handle: "siddharth-09",
    name: "Siddharth Narayanan",
    department: "Electrical and Electronics Engineering",
    year: "3rd year",
    skills: ["Robotics", "Computer Vision", "Python"],
    followers: 58,
    following: 31,
    projects: 2,
  },
  {
    id: "ishita-12",
    handle: "ishita-12",
    name: "Ishita Srinivasan",
    department: "Computer Science and Engineering",
    year: "Final year",
    skills: ["UI/UX", "React", "Prototyping"],
    followers: 102,
    following: 56,
    projects: 4,
  },
];

export const MOCK_STUDENT_PROFILES: Record<string, MockStudentProfile> = {
  "arjun-01": {
    introduction: "Building thoughtful web products and learning by shipping side projects.",
    college,
    location: "Chennai, Tamil Nadu",
    interests: ["Open source", "Developer tools", "Web accessibility"],
    connectionStatus: "none",
    publishedProjects: [],
  },
  "kavya-02": {
    introduction: "Exploring computer vision and practical machine-learning applications.",
    college,
    location: "Chennai, Tamil Nadu",
    interests: ["AI research", "Assistive technology", "Hackathons"],
    connectionStatus: "outgoing-pending",
    publishedProjects: [],
  },
  "vikram-03": {
    introduction: "I like making small devices solve real-world problems.",
    college,
    location: "Chennai, Tamil Nadu",
    interests: ["Smart devices", "Robotics", "Sustainability"],
    connectionStatus: "incoming-pending",
    publishedProjects: [],
  },
  "sneha-04": {
    introduction: "Designing accessible experiences and bringing ideas to life with prototypes.",
    college,
    location: "Chennai, Tamil Nadu",
    interests: ["Product design", "Accessibility", "Mobile apps"],
    connectionStatus: "none",
    publishedProjects: [],
  },
  "varun-11": {
    introduction: "Curious about data, machine learning and building useful tools.",
    college,
    location: "Chennai, Tamil Nadu",
    interests: ["Data science", "Cloud", "Open source"],
    connectionStatus: "none",
    publishedProjects: [],
  },
  "lakshmi-06": {
    introduction: "A frontend developer interested in cloud products and clean interfaces.",
    college,
    location: "Chennai, Tamil Nadu",
    interests: ["Web development", "Cloud computing", "Design systems"],
    connectionStatus: "none",
    publishedProjects: [
      {
        id: "7764bfc9-b922-3253-1a70-f8d9397c6994",
        title: "GreenGrid",
        tagline: "A campus energy dashboard for greener buildings.",
        status: "published",
      },
    ],
  },
  "nikhil-07": {
    introduction: "Learning mobile development and building my first Android projects.",
    college,
    location: "Chennai, Tamil Nadu",
    interests: ["Mobile apps", "Game development", "Hackathons"],
    connectionStatus: "none",
    publishedProjects: [
      {
        id: "0caa0344-f038-f6c0-8af7-a8b1060256fc",
        title: "SmartParking SVCE",
        tagline: "A real-time view of parking availability around campus.",
        status: "featured",
      },
    ],
  },
  "pooja-08": {
    introduction: "Connecting embedded systems with software to build helpful prototypes.",
    college,
    location: "Chennai, Tamil Nadu",
    interests: ["Smart campus", "Embedded systems", "Robotics"],
    connectionStatus: "incoming-pending",
    publishedProjects: [],
  },
  "siddharth-09": {
    introduction: "Interested in robotics, perception and computer-vision projects.",
    college,
    location: "Chennai, Tamil Nadu",
    interests: ["Autonomous systems", "AI", "Electronics"],
    connectionStatus: "incoming-pending",
    publishedProjects: [
      {
        id: "ed9bb15f-bb11-d460-ff33-232018f6c82d",
        title: "FinLit",
        tagline: "A friendly toolkit for building everyday financial literacy.",
        status: "published",
      },
    ],
  },
  "ishita-12": {
    introduction: "Design-minded developer creating clear, friendly user experiences.",
    college,
    location: "Chennai, Tamil Nadu",
    interests: ["Product design", "Frontend engineering", "Creative coding"],
    connectionStatus: "connected",
    publishedProjects: [],
  },
};

export const INITIAL_FOLLOWER_IDS = ["arjun-01", "sneha-04", "lakshmi-06", "varun-11"];
export const INITIAL_FOLLOWING_IDS = ["kavya-02", "ishita-12", "nikhil-07"];

export const INITIAL_REQUESTS: ConnectionRequest[] = [
  { studentId: "vikram-03", requestedAt: "Today" },
  { studentId: "pooja-08", requestedAt: "Yesterday" },
  { studentId: "siddharth-09", requestedAt: "2 days ago" },
];
