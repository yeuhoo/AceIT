import InterviewCard from "@/components/InterviewCard";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/actions/auth.action";
import {
  getFeedbackByInterviewId,
  getInterviewsByUserId,
  getLatestInterviews,
} from "@/lib/actions/general.action";
import Image from "next/image";
import Link from "next/link";

const Page = async () => {
  const user = await getCurrentUser();

  if (!user?.id) {
    return (
      <div className="flex flex-col items-center justify-center gap-4">
        <h2>Please sign in to view your interviews</h2>
        <Button asChild className="btn-primary">
          <Link href="/sign-in">Sign In</Link>
        </Button>
      </div>
    );
  }

  const [userInterviews, latestInterviews] = await Promise.all([
    getInterviewsByUserId(user.id),
    getLatestInterviews({ userId: user.id }),
  ]);

  const hasPastInterviews = userInterviews && userInterviews.length > 0;
  const hasUpcomingInterviews = latestInterviews && latestInterviews.length > 0;
  const userInterviewsWithFeedback = await Promise.all(
    (userInterviews || []).map(async (interview) => ({
      ...interview,
      feedback:
        interview.id && interview.userId
          ? await getFeedbackByInterviewId({
              interviewId: interview.id,
              userId: interview.userId,
            })
          : null,
    }))
  );
  const latestInterviewsWithFeedback = await Promise.all(
    (latestInterviews || []).map(async (interview) => ({
      ...interview,
      feedback:
        interview.id && interview.userId
          ? await getFeedbackByInterviewId({
              interviewId: interview.id,
              userId: interview.userId,
            })
          : null,
    }))
  );

  return (
    <>
      <section className="card-cta">
        <div className="flex flex-col gap-6 max-w-lg">
          <h2>Practice your interviews with AI</h2>
          <p className="text-lg">
            Practice on real interview questions and get insant feedback
          </p>
          <Button asChild className="btn-primary max-sm:w-full">
            <Link href="/interview">Start an Interview</Link>
          </Button>
        </div>

        <Image
          src="/robot.png"
          alt="robot"
          width={400}
          height={400}
          className="max-sm:hidden"
        />
      </section>

      <section className="flex flex-col gap-6 mt-8">
        <h2>Your Interviews</h2>
        <div className="interviews-section">
          {hasPastInterviews ? (
            userInterviewsWithFeedback.map((interview) => (
              <InterviewCard {...interview} key={interview.id} />
            ))
          ) : (
            <p>You haven't take any interviews yet</p>
          )}
        </div>
      </section>
      <section className="flex flex-col gap-6 mt-8">
        <h2>Take an Interview</h2>
        <div className="interviews-section">
          {hasUpcomingInterviews ? (
            latestInterviewsWithFeedback.map((interview) => (
              <InterviewCard {...interview} key={interview.id} />
            ))
          ) : (
            <p>There are no new interviews available</p>
          )}
        </div>
      </section>
    </>
  );
};

export default Page;
