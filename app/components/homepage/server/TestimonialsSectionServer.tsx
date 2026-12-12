import { logger } from '@/app/lib/logger';
import { FiStar } from 'react-icons/fi';
import { successStoryService, type SuccessStory } from '@/app/services/successStories';
import { formatImageUrl } from '@/app/utils/url-helpers';
import DefaultAvatar from '@/components/DefaultAvatar';
import AnalyticsTrackingClient from '../AnalyticsTrackingClient';

async function fetchSuccessStories(): Promise<SuccessStory[]> {
  try {
    const stories = await successStoryService.getActiveStories(6);
    return Array.isArray(stories.data) ? stories.data : [];
  } catch (error) {
    logger.error('Error loading success stories:', error);
    return [];
  }
}

export default async function TestimonialsSectionServer() {
  const successStories = await fetchSuccessStories();

  return (
    <AnalyticsTrackingClient sectionId="testimonials-section" eventType="testimonials">
      <div id="testimonials-section" className="bg-white py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Success Stories</h2>
            <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto">
              Discover how JobLumin helped professionals find their dream careers and companies build great teams
            </p>
          </div>

          {successStories.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <div className="bg-gray-50 rounded-lg p-6 sm:p-8">
                <FiStar className="mx-auto mb-4 text-gray-400" size={48} />
                <p className="text-sm sm:text-base">No success stories available at the moment.</p>
                <p className="text-xs sm:text-sm mt-2">Check back soon for inspiring career journeys!</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {successStories.map((story) => (
                <div key={story.id} className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center mb-4 sm:mb-6">
                    {story.image_url ? (
                      <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full overflow-hidden mr-3 sm:mr-4 flex-shrink-0">
                        <img
                          src={formatImageUrl(story.image_url)}
                          alt={story.name || 'Success story candidate'}
                          width={64}
                          height={64}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="mr-3 sm:mr-4 flex-shrink-0">
                        <DefaultAvatar
                          name={story.name || 'Candidate'}
                          type="candidate"
                          size="lg"
                          className="w-12 h-12 sm:w-16 sm:h-16"
                        />
                      </div>
                    )}
                    <div>
                      <h3 className="font-semibold text-gray-900 text-sm sm:text-base">{story.name}</h3>
                      {story.role && (
                        <p className="text-xs sm:text-sm text-gray-600">{story.role}</p>
                      )}
                    </div>
                  </div>

                  <blockquote className="text-gray-700 italic mb-4 text-sm sm:text-base">
                    &ldquo;{story.quote || 'Great experience with JobLumin!'}&rdquo;
                  </blockquote>

                  <div className="flex items-center">
                    <div className="flex text-yellow-400 mr-2">
                      {[...Array(5)].map((_, i) => (
                        <FiStar key={i} size={16} className="fill-current" />
                      ))}
                    </div>
                    <span className="text-xs sm:text-sm text-gray-500">Verified Success Story</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AnalyticsTrackingClient>
  );
}