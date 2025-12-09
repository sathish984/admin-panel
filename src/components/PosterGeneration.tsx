import { useState, useEffect, ChangeEvent, FormEvent, KeyboardEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { Toggle } from '@/components/ui/toggle'
import { useAuth } from '@/contexts/AuthContext'
import {
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  Building2,
  MapPin,
  DollarSign,
  Calendar,
  Users,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Menu,
  Home,
  BarChart3,
  Settings,
  LogOut,
  User,
  Waves,
  MessageSquare,
  Map,
  Image,
  Download,
  Share2,
  Palette,
  Type,
  Layout
} from 'lucide-react'

const API_BASE_URL = (import.meta as any).env.VITE_API_BASE_URL

// Interfaces
interface Poster {
  id?: string
  _id?: string
  title?: string
  propertyTitle?: string
  description?: string
  price?: number
  location?: string
  imageUrl?: string
  template?: string
  colors?: {
    primary: string
    secondary: string
    background: string
  }
  status?: string
  createdAt?: string
}

interface FormData {
  title: string
  image: string
  nearbyLocation: string
  location: string
}

interface FormErrors {
  title?: string
  propertyTitle?: string
  description?: string
  price?: string
  location?: string
  imageUrl?: string
  template?: string
  primaryColor?: string
  secondaryColor?: string
  backgroundColor?: string
  submit?: string
}

interface MenuItem {
  icon: React.ComponentType<{ className?: string }>
  label: string
  href: string
}

export default function PosterGeneration() {
  const [posters, setPosters] = useState<Poster[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedPoster, setSelectedPoster] = useState<Poster | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Add Poster Form State
  const [formData, setFormData] = useState<FormData>({
    title: '',
    image: 'poster.jpg',
    nearbyLocation: '',
    location: ''
  })
  const [formErrors, setFormErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const navigate = useNavigate()
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { user, logout } = useAuth()

  const isAddMode = searchParams.get('mode') === 'add'
  const isEditMode = searchParams.get('mode') === 'edit' && id
  const isDetailView = id && !isEditMode && !isAddMode

  useEffect(() => {
    if (isDetailView || isEditMode) {
      fetchPosterDetails()
    } else if (!isAddMode) {
      fetchPosters()
    } else {
      setLoading(false)
    }
  }, [currentPage, statusFilter, id])

  // Populate form data when editing
  useEffect(() => {
    if (isEditMode && selectedPoster) {
      setFormData({
        title: selectedPoster.title || '',
        propertyTitle: selectedPoster.propertyTitle || '',
        description: selectedPoster.description || '',
        price: selectedPoster.price ? selectedPoster.price.toString() : '',
        location: selectedPoster.location || '',
        imageUrl: selectedPoster.imageUrl || '',
        template: selectedPoster.template || 'modern',
        primaryColor: selectedPoster.colors?.primary || '#1f2937',
        secondaryColor: selectedPoster.colors?.secondary || '#3b82f6',
        backgroundColor: selectedPoster.colors?.background || '#ffffff'
      })
    }
  }, [isEditMode, selectedPoster])

  // Handle refresh parameter to force data reload
  useEffect(() => {
    const refreshParam = searchParams.get('refresh')
    if (refreshParam && !isAddMode && !isDetailView && !isEditMode) {
      fetchPosters()
      // Clean up the URL by removing the refresh parameter
      const newSearchParams = new URLSearchParams(searchParams)
      newSearchParams.delete('refresh')
      const newUrl = `${window.location.pathname}${newSearchParams.toString() ? '?' + newSearchParams.toString() : ''}`
      window.history.replaceState({}, '', newUrl)
    }
  }, [searchParams, isAddMode, isDetailView, isEditMode])

  const getAuthHeaders = () => {
    const token = localStorage.getItem('authToken')
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    }
  }

  const fetchPosters = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '20',
        ...(statusFilter !== 'all' && { status: statusFilter }),
      })

      const response = await fetch(`${API_BASE_URL}/posters?${params}`, {
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Failed to fetch posters')

      const data = await response.json()
      // Handle both response formats
      const postersData = data.data || data
      const paginationData = data.pagination || {}

      setPosters(Array.isArray(postersData) ? postersData : [])
      setTotalPages(paginationData.totalPages || 1)
    } catch (error) {
      console.error('Error fetching posters:', error)
      setPosters([])
    } finally {
      setLoading(false)
    }
  }

  const fetchPosterDetails = async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_BASE_URL}/posters/${id}`, {
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Failed to fetch poster details')

      const data = await response.json()
      // Handle both response formats
      setSelectedPoster(data.data || data)
    } catch (error) {
      console.error('Error fetching poster details:', error)
    } finally {
      setLoading(false)
    }
  }

  const togglePosterStatus = async (posterId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'active' ? 'draft' : 'active'
      const response = await fetch(`${API_BASE_URL}/posters/${posterId}/status`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) throw new Error('Failed to update poster status')

      // Refetch posters to show updated data
      await fetchPosters()
    } catch (error) {
      console.error('Error updating poster status:', error)
    }
  }

  const deletePoster = async (posterId: string) => {
    if (!confirm('Are you sure you want to delete this poster?')) return

    try {
      const response = await fetch(`${API_BASE_URL}/posters/${posterId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Failed to delete poster')

      // Remove from local state
      setPosters(prev => prev.filter(poster => poster.id !== posterId))
    } catch (error) {
      console.error('Error deleting poster:', error)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/auth/sign-in')
  }

  // Form validation
  const validateForm = (): FormErrors => {
    const errors: FormErrors = {}

    if (!formData.title.trim()) {
      errors.title = 'Title is required'
    }

    if (!formData.location.trim()) {
      errors.location = 'Location is required'
    }

    return errors
  }

  // Handle form input changes
  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))

    // Clear error when user starts typing
    if (formErrors[name as keyof FormErrors]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  // Handle form submission
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const errors = validateForm()
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setIsSubmitting(true)

    try {
      // Generate poster using Canvas API
      await generatePosterWithCanvas()

      // Reset form
      setFormData({
        title: '',
        image: 'poster.jpg',
        nearbyLocation: '',
        location: ''
      })
      setFormErrors({})

    } catch (error) {
      console.error('Error generating poster:', error)
      setFormErrors({ submit: error instanceof Error ? error.message : 'Failed to generate poster. Please try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Generate poster using Canvas API
  const generatePosterWithCanvas = async () => {
    return new Promise<void>((resolve, reject) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')

      if (!ctx) {
        reject(new Error('Canvas context not available'))
        return
      }

      const img = document.createElement('img') as HTMLImageElement
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        // Set canvas size to match image
        canvas.width = img.width
        canvas.height = img.height

        // Draw the base image
        ctx.drawImage(img, 0, 0)

        // Set text styling
        ctx.fillStyle = '#000000'
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 4
        ctx.font = 'bold 200px Arial'
        ctx.textAlign = 'center'

        // Add title text (centered, moved down) with text wrapping
        const titleY = 1300
        const maxWidth = canvas.width * 0.8 // 80% of canvas width
        const words = formData.title.split(' ')
        const lines = []
        let currentLine = ''

        // Split text into lines that fit within maxWidth
        for (const word of words) {
          const testLine = currentLine + (currentLine ? ' ' : '') + word
          const metrics = ctx.measureText(testLine)
          if (metrics.width > maxWidth && currentLine) {
            lines.push(currentLine)
            currentLine = word
          } else {
            currentLine = testLine
          }
        }
        lines.push(currentLine)

        // Draw each line of title text with rich spacing
        lines.forEach((line, index) => {
          const lineY = titleY + (index * 180) // 180px line spacing for richer look
          ctx.strokeText(line, canvas.width / 2, lineY)
          ctx.fillText(line, canvas.width / 2, lineY)
        })

        // Add nearby location if provided (moved up with gap)
        if (formData.nearbyLocation.trim()) {
          ctx.font = 'bold 72px Arial'
          const nearbyY = canvas.height - 240
          ctx.strokeText(`Near: ${formData.nearbyLocation}`, canvas.width / 2, nearbyY)
          ctx.fillText(`Near: ${formData.nearbyLocation}`, canvas.width / 2, nearbyY)
        }

        // Add location text (moved up with bigger gap)
        ctx.font = 'bold 80px Arial'
        const locationY = canvas.height - 140
        ctx.strokeText(formData.location, canvas.width / 2, locationY)
        ctx.fillText(formData.location, canvas.width / 2, locationY)

        // Convert canvas to blob and download
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = `${formData.title || 'poster'}.png`
            link.click()
            URL.revokeObjectURL(url)
            resolve()
          } else {
            reject(new Error('Failed to generate image blob'))
          }
        }, 'image/png')
      }

      img.onerror = () => {
        reject(new Error('Failed to load poster image'))
      }

      // Load the poster image
      img.src = `/${formData.image}`
    })
  }

  const generatePosterImage = async (poster: Poster) => {
    // This would typically call an API to generate the poster image
    // For now, we'll simulate the generation
    try {
      const response = await fetch(`${API_BASE_URL}/posters/${poster.id}/generate`, {
        method: 'POST',
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Failed to generate poster')

      // Refresh the poster data
      await fetchPosters()
    } catch (error) {
      console.error('Error generating poster:', error)
    }
  }

  const downloadPoster = async (poster: Poster) => {
    try {
      // This would typically download the generated poster image
      const link = document.createElement('a')
      link.href = poster.imageUrl || '#'
      link.download = `${poster.title || 'poster'}.png`
      link.click()
    } catch (error) {
      console.error('Error downloading poster:', error)
    }
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      {/* Logo/Brand Section */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <img
            src="/logo-sm.png"
            alt="Shri Shri Mahaperiyavaa Housing and Properties Pvt Ltd. Logo"
            className="w-8 h-8 object-contain"
          />
          {!sidebarCollapsed && (
            <div>
              <h2 className="text-primary font-bold text-sm leading-tight">Shri Shri Mahaperiyavaa</h2>
              <p className="text-gray-500 text-xs">Housing & Properties</p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item) => (
          <Button
            key={item.href}
            variant="ghost"
            className={`w-full justify-start hover:bg-primary/10 hover:text-primary transition-all duration-200 group ${
              sidebarCollapsed ? 'px-3' : 'px-4'
            }`}
            onClick={() => {
              navigate(item.href)
              setMobileMenuOpen(false)
            }}
          >
            <item.icon className="h-5 w-5 text-gray-500 group-hover:text-primary group-hover:scale-110 transition-all" />
            {!sidebarCollapsed && (
              <span className="ml-3 text-gray-700 group-hover:text-primary transition-colors">
                {item.label}
              </span>
            )}
          </Button>
        ))}
      </nav>

      {/* User Section & Logout */}
      <div className="p-4 border-t border-gray-200 space-y-3">
        {!sidebarCollapsed && (
          <div className="flex items-center space-x-3 p-3 rounded-lg bg-gray-50">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
              <User className="h-4 w-4 text-primary-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-gray-900 text-sm font-medium truncate">Admin User</p>
              <p className="text-gray-500 text-xs truncate">{user?.email || 'admin@example.com'}</p>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          className={`w-full justify-start hover:bg-red-50 hover:text-red-600 transition-all duration-200 ${
            sidebarCollapsed ? 'px-3' : 'px-4'
          }`}
          onClick={handleLogout}
        >
          <LogOut className="h-5 w-5" />
          {!sidebarCollapsed && <span className="ml-3">Logout</span>}
        </Button>
      </div>
    </div>
  )

  const menuItems = [
    { icon: Home, label: 'Dashboard', href: '/admin' },
    { icon: Building2, label: 'Properties', href: '/admin/properties' },
    { icon: Map, label: 'Plots', href: '/admin/plots' },
   
    { icon: MessageSquare, label: 'Enquiries', href: '/admin/enquiries' },
    { icon: Image, label: 'Poster Generation', href: '/admin/posters' },
  ]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="mb-8">
            <img
              src="/logo-dark-full.png"
              alt="Loading..."
              className="h-16 w-auto object-contain mx-auto animate-pulse"
            />
          </div>
          <div className="mb-4">
            <h2 className="text-xl font-bold text-primary mb-2">Loading Poster Generation</h2>
            <p className="text-gray-600 text-sm">Please wait while we load your data...</p>
          </div>
          <div className="flex justify-center space-x-2 mt-6">
            <div className="w-3 h-3 bg-primary rounded-full animate-bounce"></div>
            <div className="w-3 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-3 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    )
  }

  // Add/Edit Poster Form
  if (isAddMode || isEditMode) {
    return (
      <div className="flex h-screen bg-white">
        {/* Desktop Sidebar */}
        <div className={`hidden md:flex flex-col transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? 'w-20' : 'w-72'
        }`}>
          <div className="p-4 border-b border-gray-200">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="w-full hover:bg-primary/10 text-gray-500 hover:text-primary"
              title={sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
          <SidebarContent />
        </div>

        {/* Mobile Sidebar */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden fixed top-4 left-4 z-50 bg-white shadow-lg hover:shadow-xl transition-shadow"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0 border-r-0">
            <SidebarContent />
          </SheetContent>
        </Sheet>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <header className="bg-white border-b border-gray-200 p-4 md:ml-0 ml-16 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <h1 className="text-2xl font-bold text-gray-900">
                  {isEditMode ? 'Edit Poster' : 'Create Poster'}
                </h1>
                <div className="hidden md:flex items-center space-x-2 text-sm text-gray-500">
                  <Image className="h-4 w-4" />
                  <span>{isEditMode ? 'Update' : 'Generate New'}</span>
                </div>
              </div>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-1 p-6 overflow-auto">
            <div className="max-w-4xl mx-auto">
              <div className="mb-6">
                <Button
                  variant="outline"
                  onClick={() => navigate('/admin/posters')}
                  className="mb-4"
                >
                  <ChevronLeft className="h-4 w-4 mr-2" />
                  Back to Posters
                </Button>
                <h1 className="text-3xl font-bold text-gray-900">
                  {isEditMode ? 'Edit Poster' : 'Create New Poster'}
                </h1>
                <p className="text-gray-600 mt-1">
                  {isEditMode ? 'Update the poster details below' : 'Fill in the details to generate a promotional poster'}
                </p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Poster Information</CardTitle>
                  <CardDescription>
                    Enter all the required information for the poster generation
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Poster Information */}
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-4">
                        <div>
                          <Label htmlFor="title" className="text-sm font-medium">
                            Title <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="title"
                            name="title"
                            type="text"
                            placeholder="Enter poster title"
                            value={formData.title}
                            onChange={handleInputChange}
                            className={formErrors.title ? 'border-red-500' : ''}
                          />
                          {formErrors.title && (
                            <p className="text-red-500 text-sm mt-1">{formErrors.title}</p>
                          )}
                        </div>

                        <div>
                          <Label htmlFor="image" className="text-sm font-medium">
                            Image
                          </Label>
                          <select
                            id="image"
                            name="image"
                            value={formData.image}
                            onChange={handleInputChange}
                            className="w-full px-3 py-2 border border-gray-200 rounded-md bg-white text-gray-900 focus:border-primary focus:ring-1 focus:ring-primary"
                          >
                            <option value="poster.jpg">Poster Image</option>
                          </select>
                        </div>

                        <div>
                          <Label htmlFor="nearbyLocation" className="text-sm font-medium">
                            Nearby Location
                          </Label>
                          <Input
                            id="nearbyLocation"
                            name="nearbyLocation"
                            type="text"
                            placeholder="Enter nearby location"
                            value={formData.nearbyLocation}
                            onChange={handleInputChange}
                          />
                        </div>

                        <div>
                          <Label htmlFor="location" className="text-sm font-medium">
                            Location <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="location"
                            name="location"
                            type="text"
                            placeholder="Enter location"
                            value={formData.location}
                            onChange={handleInputChange}
                            className={formErrors.location ? 'border-red-500' : ''}
                          />
                          {formErrors.location && (
                            <p className="text-red-500 text-sm mt-1">{formErrors.location}</p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Submit Error */}
                    {formErrors.submit && (
                      <div className="bg-red-50 border border-red-200 rounded-md p-4">
                        <p className="text-red-800 text-sm">{formErrors.submit}</p>
                      </div>
                    )}

                    {/* Submit Buttons */}
                    <div className="flex items-center justify-end space-x-4 pt-6 border-t">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => navigate('/admin/posters')}
                        disabled={isSubmitting}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="min-w-[120px]"
                      >
                        {isSubmitting ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Download className="h-4 w-4 mr-2" />
                            Generate
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </div>
    )
  }

  // Poster Detail/Edit View
  if (isDetailView || isEditMode) {
    return (
      <div className="min-h-screen bg-white">
        <div className="max-w-4xl mx-auto p-6">
          <div className="mb-6">
            <Button
              variant="outline"
              onClick={() => navigate('/admin/posters')}
              className="mb-4"
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Back to Posters
            </Button>
            <h1 className="text-3xl font-bold text-gray-900">
              {isEditMode ? 'Edit Poster' : 'Poster Details'}
            </h1>
          </div>

          {selectedPoster && (
            <Card>
              <CardHeader>
                <CardTitle>{selectedPoster.title}</CardTitle>
                <CardDescription>{selectedPoster.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Property Title</Label>
                    <p className="text-gray-700">{selectedPoster.propertyTitle}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Location</Label>
                    <p className="text-gray-700">{selectedPoster.location}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Price</Label>
                    <p className="text-gray-700">₹{selectedPoster.price?.toLocaleString()}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Template</Label>
                    <p className="text-gray-700 capitalize">{selectedPoster.template}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Status</Label>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      selectedPoster.status === 'active'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {selectedPoster.status}
                    </span>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Created</Label>
                    <p className="text-gray-700">{selectedPoster.createdAt ? new Date(selectedPoster.createdAt).toLocaleDateString() : 'N/A'}</p>
                  </div>
                </div>

                {selectedPoster.colors && (
                  <div>
                    <Label className="text-sm font-medium">Color Scheme</Label>
                    <div className="flex space-x-4 mt-2">
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-6 h-6 rounded border"
                          style={{ backgroundColor: selectedPoster.colors.primary }}
                        ></div>
                        <span className="text-sm text-gray-600">Primary</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-6 h-6 rounded border"
                          style={{ backgroundColor: selectedPoster.colors.secondary }}
                        ></div>
                        <span className="text-sm text-gray-600">Secondary</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-6 h-6 rounded border"
                          style={{ backgroundColor: selectedPoster.colors.background }}
                        ></div>
                        <span className="text-sm text-gray-600">Background</span>
                      </div>
                    </div>
                  </div>
                )}

                {selectedPoster.imageUrl && (
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Property Image</Label>
                    <img
                      src={selectedPoster.imageUrl}
                      alt="Property"
                      className="w-full max-w-md h-auto rounded-lg border"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    )
  }

  // Local search filtering
  const filteredPosters = posters.filter((poster) => {
    if (!searchTerm.trim()) return true

    const searchLower = searchTerm.toLowerCase()
    const title = (poster.title || '').toLowerCase()
    const propertyTitle = (poster.propertyTitle || '').toLowerCase()
    const location = (poster.location || '').toLowerCase()
    const description = (poster.description || '').toLowerCase()

    return (
      title.includes(searchLower) ||
      propertyTitle.includes(searchLower) ||
      location.includes(searchLower) ||
      description.includes(searchLower)
    )
  })

  // Posters List View with Sidebar
  return (
    <div className="flex h-screen bg-white">
      {/* Desktop Sidebar */}
      <div className={`hidden md:flex flex-col transition-all duration-300 ease-in-out ${
        sidebarCollapsed ? 'w-20' : 'w-72'
      }`}>
        <div className="p-4 border-b border-gray-200">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full hover:bg-primary/10 text-gray-500 hover:text-primary"
            title={sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
        <SidebarContent />
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden fixed top-4 left-4 z-50 bg-white shadow-lg hover:shadow-xl transition-shadow"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 p-0 border-r-0">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 p-4 md:ml-0 ml-16 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-gray-900">Poster Generation</h1>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-6 overflow-auto">
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Poster Generation</h1>
                <p className="text-gray-600 mt-1">Create and manage promotional posters for your properties</p>
              </div>
              <Button onClick={() => navigate('/admin/posters/add?mode=add')}>
                <Plus className="h-4 w-4 mr-2" />
                Create Poster
              </Button>
            </div>




          </div>
        </main>
      </div>
    </div>
  )
}
