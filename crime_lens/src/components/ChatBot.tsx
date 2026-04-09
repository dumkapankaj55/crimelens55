'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
    MessageCircle,
    X,
    Send,
    Bot,
    User,
    MapPin,
    Newspaper,
    FileText,
    Cloud
} from 'lucide-react'

interface Message {
    id: string
    text: string
    sender: 'user' | 'bot'
    timestamp: Date
    data?: any
}

interface ChatBotProps {
    userLocation?: { lat: number; lon: number }
}

export default function ChatBot({ userLocation }: ChatBotProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            text: "Hello! I'm your Awaz Assistant. I can help you with local issues in your area and tracking existing reports using their ID. How can I assist you today?",
            sender: 'bot',
            timestamp: new Date()
        }
    ])
    const [inputMessage, setInputMessage] = useState('')
    const [isTyping, setIsTyping] = useState(false)
    const messagesEndRef = useRef<HTMLDivElement>(null)

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    useEffect(() => {
        scrollToBottom()
    }, [messages])

    const detectIntent = (message: string): string => {
        const lowerMessage = message.toLowerCase()

        if (lowerMessage.includes('report') || lowerMessage.includes('complaint') || lowerMessage.includes('issue')) {
            return 'reports'
        } else if (lowerMessage.includes('news') || lowerMessage.includes('headline')) {
            return 'news'
        } else if (lowerMessage.includes('weather') || lowerMessage.includes('temperature')) {
            return 'weather'
        } else if (lowerMessage.includes('local') || lowerMessage.includes('near me')) {
            return 'local_issues'
        }
        return 'general'
    }

    const formatBotResponse = (response: any, userMessage?: string): Message => {
        const baseMessage = {
            id: Date.now().toString(),
            sender: 'bot' as const,
            timestamp: new Date()
        }

        if (response.success && response.data) {
            // Use backend intent if available, otherwise fall back to frontend detection
            const intent = response.intent || (userMessage ? detectIntent(userMessage) : 'general')

            switch (intent) {
                case 'weather':
                    const weather = response.data
                    return {
                        ...baseMessage,
                        text: `Current weather in ${weather.city}, ${weather.country}:
🌡️ Temperature: ${weather.temperature}°C (feels like ${weather.feels_like}°C)
💧 Humidity: ${weather.humidity}%
☁️ Conditions: ${weather.description}`,
                        data: { type: 'weather', weather }
                    }

                case 'news':
                    // Check if the response indicates an error
                    if (!response.success || response.error) {
                        return {
                            ...baseMessage,
                            text: response.message || response.error || "I couldn't fetch local news right now. This might be due to:\n- Missing or invalid News API key\n- No recent news for your area\n- Network issues\n\nWould you like me to try general India news instead?",
                            data: { type: 'news', items: [], error: response.error }
                        }
                    }
                    const newsItems = response.data.items || response.data || []
                    if (newsItems.length === 0) {
                        return {
                            ...baseMessage,
                            text: "I couldn't find any local news for your area. Would you like me to show you general India news instead?",
                            data: { type: 'news', items: [] }
                        }
                    }
                    const newsText = newsItems.slice(0, 3).map((item: any, i: number) => {
                        const location = item.location ? ` (${item.location})` : '';
                        return `${i + 1}. ${item.title?.slice(0, 100)}...${location}`;
                    }).join('\n');

                    return {
                        ...baseMessage,
                        text: `Found ${newsItems.length} news articles:
${newsText}`,
                        data: { type: 'news', items: newsItems }
                    }

                case 'local_issues':
                    const rawIssues = response.data.items || response.data || []
                    const issues = rawIssues.filter((issue: any) => typeof issue.score === 'number' ? issue.score >= 0.55 : false)
                    if (issues.length === 0) {
                        return {
                            ...baseMessage,
                            text: "No high-confidence local issues found (score ≥ 0.55).",
                            data: { type: 'local_issues', items: [] }
                        }
                    }
                    return {
                        ...baseMessage,
                        text: `High-confidence matches (${issues.length}):\n${issues.slice(0, 5).map((issue: any, i: number) =>
                            `${i + 1}. ${issue.title || issue.description || 'Issue'} - ${issue.location || 'Location unknown'} (score: ${issue.score?.toFixed(2)})`
                        ).join('\n')}`,
                        data: { type: 'local_issues', items: issues }
                    }

                case 'reports':
                    // Handle report tracking response
                    if (response.data?.report_data) {
                        const report = response.data.report_data;

                        const id = report.reportId || report.id || 'Not available';
                        const status = report.status || 'Not available';
                        const type = report.type || 'Not available';
                        const title = report.title || 'Not available';

                        let locationText = 'Not available';
                        const rawLocation = report.location;
                        if (typeof rawLocation === 'string') {
                            locationText = rawLocation || 'Not available';
                        } else if (rawLocation && typeof rawLocation === 'object') {
                            locationText =
                                rawLocation.name ||
                                rawLocation.address ||
                                rawLocation.formatted ||
                                rawLocation.location ||
                                'Not available';
                        }

                        const created = report.createdAt || report.created_at || 'Not available';

                        const reportText = response.data.response ||
                            `Report #${id}\n\n` +
                            `🔹 Status: ${status}\n` +
                            `🔹 Type: ${type}\n` +
                            `🔹 Title: ${title}\n` +
                            `🔹 Location: ${locationText}\n` +
                            `🔹 Created: ${created}`;

                        return {
                            ...baseMessage,
                            text: reportText,
                            data: {
                                type: 'reports',
                                action: 'track',
                                report
                            }
                        };
                    }

                    // Default reports menu
                    return {
                        ...baseMessage,
                        text: response.data?.response || "I can help you with reports! You can submit a new report or track existing ones. What would you like to do?",
                        data: {
                            type: 'reports',
                            action: 'menu',
                            ...(response.data || {})
                        }
                    }

                default:
                    return {
                        ...baseMessage,
                        text: response.data?.response || "I understand you're asking about something. Let me help you with that.",
                        data: { type: 'general', response }
                    }
            }
        }

        return {
            ...baseMessage,
            text: response.error || response.message || "I'm having trouble processing that request. Could you please try again?",
            data: { type: 'error', error: response.error }
        }
    }

    const sendMessage = async () => {
        if (!inputMessage.trim()) return

        const userMessage: Message = {
            id: Date.now().toString(),
            text: inputMessage,
            sender: 'user',
            timestamp: new Date()
        }

        setMessages(prev => [...prev, userMessage])
        setInputMessage('')
        setIsTyping(true)

        try {
            const response = await fetch('http://localhost:8000/agent', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    message: inputMessage,
                    user_location: userLocation || { lat: 29.35, lon: 79.55 }
                })
            })

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`)
            }

            const data = await response.json()
            const botMessage = formatBotResponse(data, inputMessage)
            // Add model info to message data if available
            if (data.model && botMessage.data) {
                botMessage.data.model = data.model
            }
            setMessages(prev => [...prev, botMessage])
        } catch (error) {
            console.error('ChatBot Error:', error)
            const errorMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: "Sorry, I'm having trouble connecting right now. Please try again later.",
                sender: 'bot',
                timestamp: new Date(),
                data: { type: 'error', error: error instanceof Error ? error.message : 'Unknown error' }
            }
            setMessages(prev => [...prev, errorMessage])
        } finally {
            setIsTyping(false)
        }
    }

    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            sendMessage()
        }
    }

    const getQuickActions = () => [
        { icon: Cloud, label: 'Weather', text: 'What\'s the weather like?' },
        { icon: FileText, label: 'Reports', text: 'Help me with reports' },
        { icon: MapPin, label: 'Local Issues', text: 'Show local issues near me' }
    ]

    if (!isOpen) {
        return (
            <div className="fixed bottom-6 right-6 z-50">
                <Button
                    onClick={() => setIsOpen(true)}
                    size="lg"
                    className="rounded-full w-14 h-14 shadow-lg hover:shadow-xl transition-all duration-300 bg-primary hover:bg-primary/90"
                >
                    <MessageCircle className="w-6 h-6" />
                </Button>
                <div className="absolute -top-8 right-0 bg-background border border-border rounded-lg px-2 py-1 text-xs whitespace-nowrap">
                    Chat Assistant
                </div>
            </div>
        )
    }

    return (
        <div className="fixed bottom-6 right-6 z-50 w-96 h-[600px]">
            <Card className="h-full flex flex-col shadow-2xl border-border">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 bg-gradient-to-r from-primary/10 to-primary/5">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Bot className="w-5 h-5 text-primary" />
                        Awaz Assistant
                    </CardTitle>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsOpen(false)}
                        className="h-8 w-8 p-0"
                    >
                        <X className="w-4 h-4" />
                    </Button>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
                    <div className="flex-1 overflow-y-auto p-4" style={{ maxHeight: 'calc(600px - 180px)' }}>
                        <div className="space-y-4">
                            {messages.map((message) => (
                                <div
                                    key={message.id}
                                    className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div
                                        className={`max-w-[80%] rounded-lg px-3 py-2 ${message.sender === 'user'
                                            ? 'bg-primary text-primary-foreground'
                                            : 'bg-muted text-foreground'
                                            }`}
                                    >
                                        <div className="flex items-start gap-2">
                                            {message.sender === 'bot' && <Bot className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                                            {message.sender === 'user' && <User className="w-4 h-4 mt-0.5 flex-shrink-0" />}
                                            <div className="flex-1">
                                                <p className="text-sm whitespace-pre-line break-words">{message.text}</p>
                                                {message.data?.type === 'weather' && (
                                                    <div className="mt-2 flex items-center gap-2">
                                                        <Badge variant="secondary" className="text-xs">
                                                            🌡️ {message.data.weather.temperature}°C
                                                        </Badge>
                                                        <Badge variant="outline" className="text-xs">
                                                            {message.data.weather.description}
                                                        </Badge>
                                                    </div>
                                                )}

                                            </div>
                                        </div>
                                        <div className="text-xs opacity-70 mt-1 flex items-center justify-between">
                                            <span>{message.timestamp.toLocaleTimeString()}</span>
                                            
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {isTyping && (
                                <div className="flex justify-start">
                                    <div className="bg-muted rounded-lg px-3 py-2">
                                        <div className="flex items-center gap-2">
                                            <Bot className="w-4 h-4" />
                                            <div className="flex gap-1">
                                                <div className="w-2 h-2 bg-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                                <div className="w-2 h-2 bg-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                                <div className="w-2 h-2 bg-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>
                    </div>
                    <div className="border-t border-border p-4 bg-background flex-shrink-0">
                        <div className="flex gap-2 flex-wrap mb-3 max-h-16 overflow-y-auto">
                            {getQuickActions().slice(0, 2).map((action) => (
                                <Button
                                    key={action.label}
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setInputMessage(action.text)}
                                    className="text-xs h-8 flex-shrink-0"
                                >
                                    <action.icon className="w-3 h-3 mr-1" />
                                    {action.label}
                                </Button>
                            ))}
                        </div>

                        <div className="flex gap-2">
                            <Input
                                value={inputMessage}
                                onChange={(e) => setInputMessage(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder="Type your message..."
                                className="flex-1"
                                disabled={isTyping}
                            />
                            <Button
                                onClick={sendMessage}
                                disabled={!inputMessage.trim() || isTyping}
                                size="sm"
                                className="px-3 flex-shrink-0"
                            >
                                <Send className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}