import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  MessageCircle,
  Send,
  X,
  Minimize2,
  Sparkles,
  ExternalLink,
  Calendar,
  Mail,
  CheckCircle2,
  Loader2,
  ChevronRight,
  User,
  Building2,
  Clock
} from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import { cn } from '@/lib/utils'

// Agent IDs
const CUSTOMER_EXPERIENCE_MANAGER_ID = '69691db19ea90559bbf3d292'
const WEBSITE_NAVIGATOR_ID = '69691d3aa5272eccb326afce'
const DEMO_BOOKING_ID = '69691d59a5272eccb326afd2'
const EMAIL_OUTREACH_ID = '69691d799ea90559bbf3d291'

// TypeScript interfaces from actual_test_response schemas
interface ManagerResponse {
  manager_message: string
  routing_decision: {
    agent_to_invoke: string | null
    reason: string
    visitor_intent: string
  }
  conversation_stage: string
  context_summary: string
  next_action: string
}

interface NavigatorResponse {
  answer: string
  relevant_sections: Array<{
    section_name: string
    url: string
    description: string
  }>
  suggested_next_steps: string[]
  confidence: number
}

interface BookingResponse {
  message: string
  collected_info: {
    name: string | null
    email: string | null
    company: string | null
    use_case: string | null
    preferred_datetime: string | null
  }
  completion_status: string
  next_question: string
  booking_confirmed: boolean
}

interface EmailResponse {
  email_generated: boolean
  subject_line: string
  email_body: string
  case_studies_included: Array<{
    title: string
    industry: string
    outcome: string
  }>
  suggested_solutions: string[]
  email_sent: boolean
  send_confirmation: string | null
}

interface Message {
  id: string
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  agentName?: string
  response?: ManagerResponse | NavigatorResponse | BookingResponse | EmailResponse
  responseType?: 'manager' | 'navigator' | 'booking' | 'email'
}

interface DemoFormData {
  name: string
  email: string
  company: string
  use_case: string
  preferred_datetime: string
}

// Quick action chips
const QUICK_ACTIONS = [
  { label: 'Explore Solutions', icon: Sparkles },
  { label: 'View Case Studies', icon: ExternalLink },
  { label: 'Book Demo', icon: Calendar },
  { label: 'Pricing Info', icon: Mail }
]

// Use case options for demo booking
const USE_CASES = [
  'Marketing Automation',
  'Customer Support',
  'Sales Enablement',
  'Data Analytics',
  'Process Automation',
  'Other'
]

// Chat bubble component
function ChatBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user'

  return (
    <div className={cn('flex gap-3 mb-4', isUser ? 'flex-row-reverse' : 'flex-row')}>
      <div
        className={cn(
          'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
          isUser ? 'bg-blue-600' : 'bg-gradient-to-br from-purple-600 to-blue-600'
        )}
      >
        {isUser ? (
          <User className="w-4 h-4 text-white" />
        ) : (
          <Sparkles className="w-4 h-4 text-white" />
        )}
      </div>

      <div className={cn('flex flex-col max-w-[75%]', isUser ? 'items-end' : 'items-start')}>
        {!isUser && message.agentName && (
          <span className="text-xs text-gray-500 mb-1">{message.agentName}</span>
        )}

        <div
          className={cn(
            'rounded-2xl px-4 py-2.5 text-sm',
            isUser
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-900 border border-gray-200'
          )}
        >
          <p className="whitespace-pre-wrap">{message.content}</p>

          {/* Render response-specific UI */}
          {!isUser && message.response && message.responseType === 'navigator' && (
            <NavigatorResponseUI response={message.response as NavigatorResponse} />
          )}

          {!isUser && message.response && message.responseType === 'email' && (
            <EmailResponseUI response={message.response as EmailResponse} />
          )}
        </div>

        <span className="text-xs text-gray-400 mt-1">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  )
}

// Navigator response UI
function NavigatorResponseUI({ response }: { response: NavigatorResponse }) {
  if (!response.relevant_sections || response.relevant_sections.length === 0) return null

  return (
    <div className="mt-3 pt-3 border-t border-gray-200">
      <p className="text-xs font-semibold text-gray-600 mb-2">Relevant Resources:</p>
      <div className="space-y-2">
        {response.relevant_sections.map((section, idx) => (
          <a
            key={idx}
            href={`https://lyzr.ai${section.url}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-2 p-2 rounded-lg hover:bg-gray-50 transition-colors group"
          >
            <ChevronRight className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-purple-700 group-hover:text-purple-800 flex items-center gap-1">
                {section.section_name}
                <ExternalLink className="w-3 h-3" />
              </div>
              <p className="text-xs text-gray-600 mt-0.5">{section.description}</p>
            </div>
          </a>
        ))}
      </div>

      {response.suggested_next_steps && response.suggested_next_steps.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-gray-600 mb-1.5">Suggested Next Steps:</p>
          <div className="flex flex-wrap gap-1.5">
            {response.suggested_next_steps.map((step, idx) => (
              <Badge key={idx} variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
                {step}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// Email response UI
function EmailResponseUI({ response }: { response: EmailResponse }) {
  if (!response.email_generated) return null

  return (
    <div className="mt-3 pt-3 border-t border-gray-200">
      <div className="bg-white rounded-lg p-3 border border-gray-200">
        <div className="flex items-center gap-2 mb-2">
          <Mail className="w-4 h-4 text-purple-600" />
          <span className="text-xs font-semibold text-gray-700">{response.subject_line}</span>
        </div>

        {response.case_studies_included && response.case_studies_included.length > 0 && (
          <div className="mt-2 space-y-2">
            <p className="text-xs font-semibold text-gray-600">Case Studies Included:</p>
            {response.case_studies_included.map((study, idx) => (
              <div key={idx} className="bg-purple-50 rounded p-2 text-xs">
                <p className="font-medium text-purple-900">{study.title}</p>
                <p className="text-gray-600 mt-0.5">{study.industry} - {study.outcome}</p>
              </div>
            ))}
          </div>
        )}

        {response.suggested_solutions && response.suggested_solutions.length > 0 && (
          <div className="mt-2">
            <p className="text-xs font-semibold text-gray-600 mb-1">Solutions:</p>
            <div className="flex flex-wrap gap-1">
              {response.suggested_solutions.map((solution, idx) => (
                <Badge key={idx} variant="outline" className="text-xs">
                  {solution}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// Demo booking form component (inline)
function DemoBookingForm({
  onSubmit,
  onCancel,
  initialData
}: {
  onSubmit: (data: DemoFormData) => void
  onCancel: () => void
  initialData?: Partial<DemoFormData>
}) {
  const [formData, setFormData] = useState<DemoFormData>({
    name: initialData?.name || '',
    email: initialData?.email || '',
    company: initialData?.company || '',
    use_case: initialData?.use_case || '',
    preferred_datetime: initialData?.preferred_datetime || ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2 text-purple-900">
          <Calendar className="w-5 h-5" />
          Book Your Demo
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-sm text-gray-700">Full Name</Label>
            <Input
              id="name"
              placeholder="John Doe"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              required
              className="bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-sm text-gray-700">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="john@company.com"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              required
              className="bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="company" className="text-sm text-gray-700">Company</Label>
            <Input
              id="company"
              placeholder="Acme Corp"
              value={formData.company}
              onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
              required
              className="bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="use_case" className="text-sm text-gray-700">Use Case</Label>
            <Select
              value={formData.use_case}
              onValueChange={(value) => setFormData(prev => ({ ...prev, use_case: value }))}
              required
            >
              <SelectTrigger id="use_case" className="bg-white">
                <SelectValue placeholder="Select a use case" />
              </SelectTrigger>
              <SelectContent>
                {USE_CASES.map((useCase) => (
                  <SelectItem key={useCase} value={useCase}>
                    {useCase}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="datetime" className="text-sm text-gray-700">Preferred Date & Time</Label>
            <Input
              id="datetime"
              type="datetime-local"
              value={formData.preferred_datetime}
              onChange={(e) => setFormData(prev => ({ ...prev, preferred_datetime: e.target.value }))}
              required
              className="bg-white"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="submit" className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700">
              <Calendar className="w-4 h-4 mr-2" />
              Confirm Booking
            </Button>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

// Booking confirmation card
function BookingConfirmation({ bookingData }: { bookingData: DemoFormData }) {
  return (
    <Card className="border-green-200 bg-gradient-to-br from-green-50 to-emerald-50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2 text-green-900">
          <CheckCircle2 className="w-5 h-5 text-green-600" />
          Demo Booked Successfully!
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div className="flex items-start gap-2">
          <User className="w-4 h-4 text-gray-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium text-gray-700">Name</p>
            <p className="text-gray-600">{bookingData.name}</p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Mail className="w-4 h-4 text-gray-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium text-gray-700">Email</p>
            <p className="text-gray-600">{bookingData.email}</p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Building2 className="w-4 h-4 text-gray-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium text-gray-700">Company</p>
            <p className="text-gray-600">{bookingData.company}</p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Clock className="w-4 h-4 text-gray-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium text-gray-700">Scheduled Time</p>
            <p className="text-gray-600">
              {new Date(bookingData.preferred_datetime).toLocaleString()}
            </p>
          </div>
        </div>

        <Separator className="my-3" />

        <div className="bg-white rounded-lg p-3 border border-green-200">
          <p className="text-xs text-gray-600">
            A confirmation email has been sent to <strong>{bookingData.email}</strong>.
            Our team will reach out shortly to confirm the details.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

export default function Home() {
  const [isOpen, setIsOpen] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [showDemoForm, setShowDemoForm] = useState(false)
  const [bookingConfirmed, setBookingConfirmed] = useState(false)
  const [confirmedBookingData, setConfirmedBookingData] = useState<DemoFormData | null>(null)
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`)
  const [userId] = useState(() => `user_${Math.random().toString(36).substr(2, 9)}`)

  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  // Send welcome message when chat opens
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      sendWelcomeMessage()
    }
  }, [isOpen])

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && !isMinimized && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen, isMinimized])

  const sendWelcomeMessage = async () => {
    setLoading(true)
    try {
      const result = await callAIAgent(
        'Process this request and coordinate sub-agents',
        CUSTOMER_EXPERIENCE_MANAGER_ID,
        { user_id: userId, session_id: sessionId }
      )

      if (result.success && result.response.status === 'success') {
        const managerData = result.response.result as ManagerResponse

        const agentMessage: Message = {
          id: Date.now().toString(),
          role: 'agent',
          content: managerData.manager_message,
          timestamp: new Date(),
          agentName: 'Lyzr Assistant',
          response: managerData,
          responseType: 'manager'
        }

        setMessages([agentMessage])
      }
    } catch (error) {
      console.error('Error sending welcome message:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleQuickAction = async (action: string) => {
    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: action,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])

    // Determine which agent to call based on action
    if (action.toLowerCase().includes('demo')) {
      setShowDemoForm(true)
      // Also send to booking agent
      await sendToAgent(action, 'booking')
    } else if (action.toLowerCase().includes('pricing') || action.toLowerCase().includes('email')) {
      await sendToAgent(action, 'email')
    } else {
      await sendToAgent(action, 'navigator')
    }
  }

  const sendToAgent = async (message: string, agentType: 'manager' | 'navigator' | 'booking' | 'email') => {
    setLoading(true)

    try {
      let agentId = CUSTOMER_EXPERIENCE_MANAGER_ID
      let agentName = 'Lyzr Assistant'

      switch (agentType) {
        case 'navigator':
          agentId = WEBSITE_NAVIGATOR_ID
          agentName = 'Website Navigator'
          break
        case 'booking':
          agentId = DEMO_BOOKING_ID
          agentName = 'Demo Booking Assistant'
          break
        case 'email':
          agentId = EMAIL_OUTREACH_ID
          agentName = 'Email Outreach'
          break
      }

      const result = await callAIAgent(message, agentId, { user_id: userId, session_id: sessionId })

      if (result.success && result.response.status === 'success') {
        const agentMessage: Message = {
          id: Date.now().toString(),
          role: 'agent',
          content: extractMessageContent(result.response.result, agentType),
          timestamp: new Date(),
          agentName,
          response: result.response.result,
          responseType: agentType
        }

        setMessages(prev => [...prev, agentMessage])
      } else {
        // Error handling
        const errorMessage: Message = {
          id: Date.now().toString(),
          role: 'agent',
          content: 'I apologize, but I encountered an issue processing your request. Please try again.',
          timestamp: new Date(),
          agentName: 'System'
        }
        setMessages(prev => [...prev, errorMessage])
      }
    } catch (error) {
      console.error('Error calling agent:', error)
    } finally {
      setLoading(false)
    }
  }

  const extractMessageContent = (response: any, agentType: string): string => {
    switch (agentType) {
      case 'manager':
        return response.manager_message || 'How can I help you today?'
      case 'navigator':
        return response.answer || 'I can help you navigate our solutions.'
      case 'booking':
        return response.message || 'Let me help you book a demo.'
      case 'email':
        return response.email_generated
          ? `I've prepared a personalized email for you with relevant case studies and solutions. ${response.subject_line}`
          : 'I can help you with information about our solutions.'
      default:
        return 'How can I assist you?'
    }
  }

  const handleSendMessage = async () => {
    if (!input.trim() || loading) return

    const userInput = input.trim()
    setInput('') // Clear input immediately

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userInput,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])

    // Detect intent and route to appropriate agent
    const lowerInput = userInput.toLowerCase()

    if (lowerInput.includes('demo') || lowerInput.includes('book') || lowerInput.includes('schedule')) {
      setShowDemoForm(true)
      await sendToAgent(userInput, 'booking')
    } else if (
      lowerInput.includes('email') ||
      lowerInput.includes('send') ||
      lowerInput.includes('case study') ||
      lowerInput.includes('roi')
    ) {
      await sendToAgent(userInput, 'email')
    } else if (
      lowerInput.includes('solution') ||
      lowerInput.includes('feature') ||
      lowerInput.includes('pricing') ||
      lowerInput.includes('how') ||
      lowerInput.includes('what')
    ) {
      await sendToAgent(userInput, 'navigator')
    } else {
      // Default to manager
      await sendToAgent(userInput, 'manager')
    }
  }

  const handleDemoSubmit = async (formData: DemoFormData) => {
    setShowDemoForm(false)
    setBookingConfirmed(true)
    setConfirmedBookingData(formData)

    // Send booking data to agent
    const bookingMessage = `Book demo for ${formData.name} (${formData.email}) from ${formData.company}. Use case: ${formData.use_case}. Preferred time: ${formData.preferred_datetime}`

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: `Booking demo for ${formData.preferred_datetime}`,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])

    await sendToAgent(bookingMessage, 'booking')
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      {/* Hero Section / Landing Page */}
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-100 to-blue-100 px-4 py-2 rounded-full mb-6">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span className="text-sm font-medium text-purple-900">AI-Powered Customer Experience</span>
          </div>

          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
            Welcome to Lyzr.ai
          </h1>

          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Build enterprise-grade AI agents that automate workflows, enhance customer experiences,
            and scale your operations with unmatched security and customization.
          </p>

          <div className="flex flex-wrap gap-4 justify-center mb-12">
            <Button
              size="lg"
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
              onClick={() => setIsOpen(true)}
            >
              <MessageCircle className="w-5 h-5 mr-2" />
              Chat with Us
            </Button>
            <Button size="lg" variant="outline" onClick={() => handleQuickAction('Book Demo')}>
              <Calendar className="w-5 h-5 mr-2" />
              Book a Demo
            </Button>
          </div>

          {/* Feature Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16">
            <Card className="border-purple-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center mb-3">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-lg">AI Agent Studio</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm">
                  Build custom AI agents for content creation, customer service, data analysis, and more.
                </p>
              </CardContent>
            </Card>

            <Card className="border-blue-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center mb-3">
                  <Building2 className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-lg">Enterprise Ready</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm">
                  Secure, scalable, and compliant solutions trusted by Fortune 500 companies.
                </p>
              </CardContent>
            </Card>

            <Card className="border-indigo-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center mb-3">
                  <ExternalLink className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-lg">Easy Integration</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm">
                  Seamlessly integrate with your existing tools and workflows in minutes.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Floating Chat Widget - Collapsed */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-br from-purple-600 to-blue-600 rounded-full shadow-2xl hover:shadow-purple-500/50 transition-all hover:scale-110 flex items-center justify-center group z-50"
          aria-label="Open chat"
        >
          <MessageCircle className="w-7 h-7 text-white animate-pulse" />
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full animate-pulse" />

          {/* Tooltip */}
          <span className="absolute right-20 bg-gray-900 text-white px-3 py-2 rounded-lg text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            Chat with us
          </span>
        </button>
      )}

      {/* Chat Interface - Expanded */}
      {isOpen && (
        <div
          className={cn(
            'fixed bottom-6 right-6 w-[420px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden transition-all z-50',
            isMinimized ? 'h-16' : 'h-[650px]'
          )}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-4 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-sm">Lyzr Assistant</h3>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  <span className="text-purple-100 text-xs">Online</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="text-white hover:bg-white/20 p-1.5 rounded-lg transition-colors"
                aria-label="Minimize"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white hover:bg-white/20 p-1.5 rounded-lg transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Chat Content */}
          {!isMinimized && (
            <>
              {/* Messages Area */}
              <ScrollArea className="flex-1 p-4" ref={scrollRef}>
                <div className="space-y-1">
                  {messages.map((message) => (
                    <ChatBubble key={message.id} message={message} />
                  ))}

                  {/* Loading indicator */}
                  {loading && (
                    <div className="flex gap-3 mb-4">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-4 h-4 text-white" />
                      </div>
                      <div className="bg-gray-100 rounded-2xl px-4 py-2.5 flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                        <span className="text-sm text-gray-600">Typing...</span>
                      </div>
                    </div>
                  )}

                  {/* Demo Booking Form */}
                  {showDemoForm && !bookingConfirmed && (
                    <div className="mt-4">
                      <DemoBookingForm
                        onSubmit={handleDemoSubmit}
                        onCancel={() => setShowDemoForm(false)}
                      />
                    </div>
                  )}

                  {/* Booking Confirmation */}
                  {bookingConfirmed && confirmedBookingData && (
                    <div className="mt-4">
                      <BookingConfirmation bookingData={confirmedBookingData} />
                    </div>
                  )}
                </div>
              </ScrollArea>

              {/* Quick Actions */}
              {messages.length > 0 && !showDemoForm && !loading && (
                <div className="px-4 pb-3 flex-shrink-0">
                  <div className="flex flex-wrap gap-2">
                    {QUICK_ACTIONS.map((action) => {
                      const Icon = action.icon
                      return (
                        <button
                          key={action.label}
                          onClick={() => handleQuickAction(action.label)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-medium rounded-full transition-colors border border-purple-200"
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {action.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Input Area */}
              <div className="p-4 border-t border-gray-200 flex-shrink-0 bg-gray-50">
                <div className="flex gap-2">
                  <Input
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your message..."
                    disabled={loading}
                    className="flex-1 bg-white"
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={loading || !input.trim()}
                    size="icon"
                    className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
