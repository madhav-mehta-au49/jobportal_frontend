
"use client";

import { logger } from '@/app/lib/logger';
import {
  Box, Flex, HStack, 
  Image, Link, Text} from "@chakra-ui/react";
import { useState } from "react";
import { FiBookmark, FiShare2, FiThumbsUp } from "react-icons/fi";
import { Button } from "@/components/ui/button";

interface Job {
  title: string;
  company: string;
  location: string;
  logoUrl: string;
  jobUrl: string;
  description: string;
  has_applied?: boolean;
}

const HorizontalJobCard = ({ title, company, location, logoUrl, jobUrl, description, has_applied = false }: Job) => {
  const job = { has_applied };
  const [likes, setLikes] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);

  const handleLike = () => {
    setLikes(prev => prev + 1);
    logger.debug("Job liked!");
  };

  const handleBookmark = () => {
    setBookmarked(prev => !prev);
    logger.debug(bookmarked ? "Bookmark removed" : "Job bookmarked!");
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(jobUrl);
    logger.debug("Link copied to clipboard!");
  };

  return (
    <Box
      borderWidth="1px"
      borderRadius="lg"
      p={6}
      width="100%"
      height="auto"
      minHeight="160px"
      _hover={{
        transform: "translateY(-4px)",
        shadow: "2xl",
        boxShadow: "0 25px 50px -12px #14B8A6"
      }}
      transition="all 0.2s"
      position="relative"
      bg="white"
    >
      <Link href={jobUrl} position="absolute" inset={0} zIndex={0} aria-label="Job link" />
      
      <Flex gap={6} height="100%">
        <Image
          src={logoUrl}
          alt={`${company} logo`}
          boxSize="100px"
          borderRadius="lg"
          objectFit="cover"
        />
        
        <Flex flex={1} direction="column" justify="space-between">
          <Box>
            <Text fontSize="2xl" fontWeight="bold" mb={2} lineHeight="1.4">{title}</Text>
            <HStack gap={4} mb={3}>
              <Text fontSize="md" color="gray.600">{company}</Text>
              <Text fontSize="md" color="gray.500">•</Text>
              <Text fontSize="md" color="gray.600">{location}</Text>
            </HStack>
            <Text fontSize="md" color="gray.600" lineHeight="1.6" lineClamp={2} mb={4}>
              {description}
            </Text>
          </Box>

          <Flex justify="space-between" align="center">
            <HStack gap={2}>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLike}
                className="h-8 w-auto px-3 hover:scale-110 hover:bg-gray-100 hover:opacity-90 transition-all duration-200"
                title="Like"
              >
                <FiThumbsUp className="w-3 h-3 mr-1" />
                {likes.toString()}
              </Button>
              <Button
                variant={bookmarked ? "default" : "outline"}
                size="sm"
                onClick={handleBookmark}
                  className="h-8 w-8 hover:scale-110 hover:bg-gray-100 hover:opacity-90 transition-all duration-200"
                title="Bookmark"
              >
                <FiBookmark className="w-3 h-3" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyLink}
                className="h-8 w-8 hover:scale-110 hover:bg-gray-100 hover:opacity-90 transition-all duration-200"
                title="Copy Link"
              >
                <FiShare2 className="w-3 h-3" />
              </Button>
            </HStack>
            
            <Button
              variant={job.has_applied ? "outline" : "default"}
              size="default"
              disabled={job.has_applied}
            >
              {job.has_applied ? "Applied" : "Apply Now"}
            </Button>
          </Flex>
        </Flex>
      </Flex>
    </Box>
  );
};

export default HorizontalJobCard;
