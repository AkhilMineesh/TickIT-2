"use client";

import { useState } from "react";
import {
  HelpCircle,
  BookOpen,
  MessageCircle,
  Video,
  FileText,
  ExternalLink,
  Search,
  ChevronRight,
  Mail,
  Phone,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const faqs = [
  {
    category: "Getting Started",
    items: [
      {
        question: "How do I create a new ticket?",
        answer: "Navigate to the Tickets section and click 'Create New Ticket'. Fill in the required information including title, description, priority, and category, then submit.",
      },
      {
        question: "How do I view my assigned tickets?",
        answer: "Go to the Dashboard to see all tickets assigned to you. You can filter by status, priority, or search for specific tickets.",
      },
      {
        question: "What is the difference between status and priority?",
        answer: "Status indicates the current state of the ticket (New, Processing, Pending, Solved, Closed). Priority indicates the urgency level (Low, Medium, High, Critical).",
      },
    ],
  },
  {
    category: "Working with Tickets",
    items: [
      {
        question: "How do I update a ticket status?",
        answer: "Open the ticket and use the status dropdown in the ticket details page. Select the new status and save your changes.",
      },
      {
        question: "Can I reassign tickets?",
        answer: "Yes, if you have admin privileges, you can reassign tickets to other team members from the ticket details page or the main tickets table.",
      },
      {
        question: "How do I add comments to a ticket?",
        answer: "Open the ticket and scroll to the conversation section. Type your comment in the input field and click send to add it to the ticket thread.",
      },
    ],
  },
  {
    category: "Knowledge Base",
    items: [
      {
        question: "How do I search the Knowledge Base?",
        answer: "Use the search bar in the Knowledge Base section. You can search by keywords, category, or tags to find relevant articles.",
      },
      {
        question: "Can I create Knowledge Base articles?",
        answer: "Yes, if you have admin or support permissions, you can create and edit Knowledge Base articles to help users find solutions to common issues.",
      },
    ],
  },
  {
    category: "SLA & Analytics",
    items: [
      {
        question: "What is SLA?",
        answer: "SLA (Service Level Agreement) defines the expected response and resolution times for tickets. The system tracks these automatically.",
      },
      {
        question: "How do I view analytics and reports?",
        answer: "Navigate to the Analytics or Reports section to view ticket statistics, trends, team performance, and other metrics.",
      },
    ],
  },
];

const quickLinks = [
  {
    title: "Knowledge Base",
    description: "Browse articles and solutions",
    icon: BookOpen,
    url: "/dashboard/knowledge-base",
  },
  {
    title: "Create Ticket",
    description: "Submit a new support request",
    icon: MessageCircle,
    url: "/dashboard/tickets",
  },
  {
    title: "View Reports",
    description: "Access analytics and insights",
    icon: FileText,
    url: "/dashboard/reports",
  },
  {
    title: "Team Dashboard",
    description: "Manage your team",
    icon: HelpCircle,
    url: "/dashboard/team",
  },
];

export function HelpContent() {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredFAQs = faqs.map((category) => ({
    ...category,
    items: category.items.filter(
      (item) =>
        item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.answer.toLowerCase().includes(searchQuery.toLowerCase())
    ),
  })).filter((category) => category.items.length > 0);

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6 overflow-auto">
      <div className="flex items-center gap-3 mb-2">
        <HelpCircle className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Get Help</h1>
          <p className="text-muted-foreground">Find answers and resources to help you use TickIT</p>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {quickLinks.map((link) => (
          <Card key={link.title} className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <link.icon className="h-6 w-6 text-primary mb-2" />
              <CardTitle className="text-lg">{link.title}</CardTitle>
              <CardDescription>{link.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full" asChild>
                <a href={link.url}>
                  Go to {link.title}
                  <ChevronRight className="h-4 w-4 ml-2" />
                </a>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle>Search Help</CardTitle>
          <CardDescription>Search for answers to common questions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search for help topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* FAQs */}
      <Card>
        <CardHeader>
          <CardTitle>Frequently Asked Questions</CardTitle>
          <CardDescription>Common questions and answers</CardDescription>
        </CardHeader>
        <CardContent>
          <Accordion type="multiple" className="w-full">
            {filteredFAQs.length > 0 ? (
              filteredFAQs.map((category, categoryIndex) => (
                <div key={categoryIndex} className="mb-6">
                  <h3 className="text-lg font-semibold mb-3">{category.category}</h3>
                  {category.items.map((item, itemIndex) => (
                    <AccordionItem
                      key={itemIndex}
                      value={`${categoryIndex}-${itemIndex}`}
                      className="mb-2"
                    >
                      <AccordionTrigger className="text-left">
                        {item.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">
                        {item.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-center py-8">
                No results found for "{searchQuery}". Try a different search term.
              </p>
            )}
          </Accordion>
        </CardContent>
      </Card>

      {/* Contact Support */}
      <Card>
        <CardHeader>
          <CardTitle>Still Need Help?</CardTitle>
          <CardDescription>Contact our support team</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-4">
            <Mail className="h-5 w-5 text-primary mt-1" />
            <div>
              <h4 className="font-semibold">Email Support</h4>
              <p className="text-sm text-muted-foreground">
                Send us an email and we'll get back to you within 24 hours
              </p>
              <p className="text-sm font-medium mt-1">support@tickit.com</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <Phone className="h-5 w-5 text-primary mt-1" />
            <div>
              <h4 className="font-semibold">Phone Support</h4>
              <p className="text-sm text-muted-foreground">
                Call us during business hours (9 AM - 6 PM IST)
              </p>
              <p className="text-sm font-medium mt-1">+91-XXX-XXXX-XXXX</p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <Clock className="h-5 w-5 text-primary mt-1" />
            <div>
              <h4 className="font-semibold">Response Time</h4>
              <p className="text-sm text-muted-foreground">
                We typically respond within 2-4 hours during business days
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

