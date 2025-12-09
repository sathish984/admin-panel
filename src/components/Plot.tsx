import { useState, useEffect, ChangeEvent, FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Toggle } from "@/components/ui/toggle"
import { useAuth } from "@/contexts/AuthContext"
import {
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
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
  Building2,
  MessageSquare,
  Map,
  Waves,
  Image
} from 'lucide-react'

const API_BASE_URL = (import.meta as any).env.VITE_API_BASE_URL

// Interfaces
interface Plot {
  id?: string
  _id?: string
  property?: string
  plot_number?: number
  total_square_feet?: number
  is_active?: boolean
  plot_type?: string
  meta?: {
    features?: string[]
  }
  createdAt?: string
}

interface FormData {
  property: string
  plot_number: string
  total_square_feet: string
  is_active: boolean
  plot_type: string
  features: string[]
  newFeature?: string
}

interface FormErrors {
  property?: string
  plot_number?: string
  total_square_feet?: string
  plot_type?: string
  features?: string
  submit?: string
}

interface MenuItem {
  icon: React.ComponentType<{ className?: string }>
  label: string
  href: string
}

export default function Plot() {
  const [plots, setPlots] = useState<Plot[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedPlot, setSelectedPlot] = useState<Plot | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Add Plot Form State
  const [formData, setFormData] = useState<FormData>({
    property: '',
    plot_number: '',
    total_square_feet: '',
    is_active: true,
    plot_type: '',
    features: [],
    newFeature: ''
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
      fetchPlotDetails()
    } else if (!isAddMode) {
      fetchPlots()
    } else {
      setLoading(false)
    }
  }, [currentPage, statusFilter, typeFilter, id])

  // Populate form data when editing
  useEffect(() => {
    if (isEditMode && selectedPlot) {
      const newFormData = {
        property: selectedPlot.property ?? '',
        plot_number: selectedPlot.plot_number ? selectedPlot.plot_number.toString() : '',
        total_square_feet: selectedPlot.total_square_feet ? selectedPlot.total_square_feet.toString() : '',
        is_active: selectedPlot.is_active ?? true,
        plot_type: selectedPlot.plot_type ?? '',
        features: selectedPlot.meta?.features ?? [],
        newFeature: ''
      }
      setFormData(newFormData)
    }
  }, [isEditMode, selectedPlot])

  // Handle refresh parameter to force data reload
  useEffect(() => {
    const refreshParam = searchParams.get('refresh')
    if (refreshParam && !isAddMode && !isDetailView && !isEditMode) {
      fetchPlots()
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

  const fetchPlots = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '30',
      })

      const response = await fetch(`${API_BASE_URL}/plots?${params}`, {
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Failed to fetch plots')

      const data = await response.json()

      // Handle both response formats
      const plotsData = data.data || data
      const paginationData = data.pagination || {}
      setPlots(Array.isArray(plotsData) ? plotsData : [])
      setTotalPages(paginationData.totalPages || 1)
    } catch (error) {
      console.error('Error fetching plots:', error)
      setPlots([])
    } finally {
      setLoading(false)
    }
  }

  const fetchPlotDetails = async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_BASE_URL}/plots/${id}`, {
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Failed to fetch plot details')

      const data = await response.json()
      // Handle both response formats
      setSelectedPlot(data.data || data)
    } catch (error) {
      console.error('Error fetching plot details:', error)
    } finally {
      setLoading(false)
    }
  }

  const togglePlotStatus = async (plotId: string, currentStatus: boolean) => {
    try {
      const newStatus = !currentStatus
      const response = await fetch(`${API_BASE_URL}/plots/${plotId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ is_active: newStatus }),
      })

      if (!response.ok) throw new Error('Failed to update plot status')

      // Refetch plots to show updated data
      await fetchPlots()
    } catch (error) {
      console.error('Error updating plot status:', error)
    }
  }

  const deletePlot = async (plotId: string) => {
    if (!confirm('Are you sure you want to delete this plot?')) return

    try {
      const response = await fetch(`${API_BASE_URL}/plots/${plotId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error('Failed to delete plot')

      // Refetch plots to show updated data
      await fetchPlots()
    } catch (error) {
      console.error('Error deleting plot:', error)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/auth/sign-in')
  }

  // Form validation
  const validateForm = (): FormErrors => {
    const errors: FormErrors = {}

    if (!formData.property.trim()) {
      errors.property = 'Property ID is required'
    }

    if (!formData.plot_number.trim()) {
      errors.plot_number = 'Plot number is required'
    } else {
      const plotNumber = parseInt(formData.plot_number)
      if (isNaN(plotNumber) || plotNumber <= 0) {
        errors.plot_number = 'Plot number must be a positive integer'
      }
    }

    if (!formData.total_square_feet.trim()) {
      errors.total_square_feet = 'Total square feet is required'
    } else {
      const area = parseFloat(formData.total_square_feet)
      if (isNaN(area) || area <= 0) {
        errors.total_square_feet = 'Total square feet must be a positive number'
      } else if (area > 100000) {
        errors.total_square_feet = 'Total square feet cannot exceed 100,000 sq ft'
      }
    }

    if (!formData.plot_type.trim()) {
      errors.plot_type = 'Plot type is required'
    }

    return errors
  }

  // Handle form input changes
  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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

  // Handle features - add new feature
  const addFeature = () => {
    const newFeature = formData.newFeature?.trim()
    if (newFeature && !formData.features.includes(newFeature)) {
      setFormData(prev => ({
        ...prev,
        features: [...prev.features, newFeature],
        newFeature: ''
      }))
    }
  }

  // Handle features - remove feature
  const removeFeature = (featureToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      features: formData.features.filter(feature => feature !== featureToRemove)
    }))
  }

  // Handle new feature input
  const handleNewFeatureChange = (e: ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      newFeature: e.target.value
    }))
  }

  // Handle features input (for backward compatibility)
  const handleFeaturesChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    const features = value.split(',').map(item => item.trim()).filter(item => item.length > 0)
    setFormData(prev => ({
      ...prev,
      features
    }))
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
      const payload = {
        property: formData.property.trim(),
        plot_number: parseInt(formData.plot_number),
        total_square_feet: parseFloat(formData.total_square_feet),
        is_active: formData.is_active,
        plot_type: formData.plot_type.trim(),
        meta: {
          features: formData.features
        }
      }

      let response
      if (isEditMode) {
        // Update existing plot
        response = await fetch(`${API_BASE_URL}/plots/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload)
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.message || 'Failed to update plot')
        }

        // Navigate back to plots list with refresh flag
        navigate('/admin/plots?refresh=' + Date.now())
      } else {
        // Create new plot
        response = await fetch(`${API_BASE_URL}/plots`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload)
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.message || 'Failed to create plot')
        }

        // Reset form
        setFormData({
          property: '',
          plot_number: '',
          total_square_feet: '',
          is_active: true,
          plot_type: '',
          features: [],
          newFeature: ''
        })
        setFormErrors({})

        // Navigate back to plots list with refresh flag
        navigate('/admin/plots?refresh=' + Date.now())
      }

    } catch (error) {
      console.error(`Error ${isEditMode ? 'updating' : 'creating'} plot:`, error)
      setFormErrors({ submit: error instanceof Error ? error.message : `Failed to ${isEditMode ? 'update' : 'create'} plot. Please try again.` })
    } finally {
      setIsSubmitting(false)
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
            <h2 className="text-xl font-bold text-primary mb-2">Loading Plots</h2>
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

  // Add/Edit Plot Form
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
                  {isEditMode ? 'Edit Plot' : 'Add Plot'}
                </h1>
                <div className="hidden md:flex items-center space-x-2 text-sm text-gray-500">
                  <Map className="h-4 w-4" />
                  <span>{isEditMode ? 'Update' : 'Create New'}</span>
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
                  onClick={() => navigate('/admin/plots')}
                  className="mb-4"
                >
                  <ChevronLeft className="h-4 w-4 mr-2" />
                  Back to Plots
                </Button>
                <h1 className="text-3xl font-bold text-gray-900">
                  {isEditMode ? 'Edit Plot' : 'Add New Plot'}
                </h1>
                <p className="text-gray-600 mt-1">
                  {isEditMode ? 'Update the plot details below' : 'Fill in the details to create a new plot'}
                </p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Plot Information</CardTitle>
                  <CardDescription>
                    Enter all the required information for the new plot
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Basic Information */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium text-gray-900">Basic Information</h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="property" className="text-sm font-medium">
                            Property ID <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="property"
                            name="property"
                            type="text"
                            placeholder="Enter the property ID"
                            value={formData.property}
                            onChange={handleInputChange}
                            className={formErrors.property ? 'border-red-500' : ''}
                          />
                          {formErrors.property && (
                            <p className="text-red-500 text-sm mt-1">{formErrors.property}</p>
                          )}
                        </div>

                        <div>
                          <Label htmlFor="plot_number" className="text-sm font-medium">
                            Plot Number <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="plot_number"
                            name="plot_number"
                            type="number"
                            placeholder="Enter plot number"
                            value={formData.plot_number}
                            onChange={handleInputChange}
                            className={formErrors.plot_number ? 'border-red-500' : ''}
                          />
                          {formErrors.plot_number && (
                            <p className="text-red-500 text-sm mt-1">{formErrors.plot_number}</p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="total_square_feet" className="text-sm font-medium">
                            Total Square Feet <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="total_square_feet"
                            name="total_square_feet"
                            type="number"
                            step="0.01"
                            placeholder="Enter total square feet"
                            value={formData.total_square_feet}
                            onChange={handleInputChange}
                            className={formErrors.total_square_feet ? 'border-red-500' : ''}
                          />
                          {formErrors.total_square_feet && (
                            <p className="text-red-500 text-sm mt-1">{formErrors.total_square_feet}</p>
                          )}
                        </div>

                        <div>
                          <Label htmlFor="plot_type" className="text-sm font-medium">
                            Plot Type <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="plot_type"
                            name="plot_type"
                            type="text"
                            placeholder="Enter plot type (e.g., shop, residential)"
                            value={formData.plot_type}
                            onChange={handleInputChange}
                            className={formErrors.plot_type ? 'border-red-500' : ''}
                          />
                          {formErrors.plot_type && (
                            <p className="text-red-500 text-sm mt-1">{formErrors.plot_type}</p>
                          )}
                        </div>
                      </div>

                      {/* Features */}
                      <div className="space-y-4">
                        <h3 className="text-lg font-medium text-gray-900">Features</h3>

                        <div className="space-y-3">
                          {/* Add New Feature */}
                          <div className="flex gap-2">
                            <Input
                              type="text"
                              placeholder="Enter feature"
                              value={formData.newFeature || ''}
                              onChange={handleNewFeatureChange}
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault()
                                  addFeature()
                                }
                              }}
                              className="flex-1"
                            />
                            <Button
                              type="button"
                              onClick={addFeature}
                              variant="outline"
                              size="sm"
                              className="px-4"
                            >
                              <Plus className="h-4 w-4 mr-1" />
                              Add
                            </Button>
                          </div>

                          {/* Current Features */}
                          {formData.features.length > 0 && (
                            <div className="space-y-2">
                              <Label className="text-sm font-medium text-gray-700">
                                Added Features ({formData.features.length})
                              </Label>
                              <div className="flex flex-wrap gap-2">
                                {formData.features.map((feature, index) => (
                                  <div
                                    key={index}
                                    className="flex items-center gap-1 bg-blue-50 text-blue-800 px-3 py-1 rounded-full text-sm"
                                  >
                                    <span>{feature}</span>
                                    <button
                                      type="button"
                                      onClick={() => removeFeature(feature)}
                                      className="ml-1 text-blue-600 hover:text-blue-800 hover:bg-blue-100 rounded-full p-0.5 transition-colors"
                                      title="Remove feature"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          <p className="text-gray-500 text-sm">
                            Add features one by one. Click the "Add" button or press Enter to add each feature.
                          </p>
                        </div>
                      </div>
                    </div>



                    {/* Active Status */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium text-gray-900">Status</h3>

                      <div className="flex items-center space-x-2">
                        <input
                          id="is_active"
                          name="is_active"
                          type="checkbox"
                          checked={formData.is_active}
                          onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                          className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                        />
                        <Label htmlFor="is_active" className="text-sm font-medium">
                          Active
                        </Label>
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
                        onClick={() => navigate('/admin/plots')}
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
                            {isEditMode ? 'Updating...' : 'Creating...'}
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4 mr-2" />
                            {isEditMode ? 'Update Plot' : 'Create Plot'}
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

  // Plot Detail/Edit View
  if (isDetailView || isEditMode) {
    return (
      <div className="min-h-screen bg-white">
        <div className="max-w-4xl mx-auto p-6">
          <div className="mb-6">
            <Button
              variant="outline"
              onClick={() => navigate('/admin/plots')}
              className="mb-4"
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Back to Plots
            </Button>
            <h1 className="text-3xl font-bold text-gray-900">
              {isEditMode ? 'Edit Plot' : 'Plot Details'}
            </h1>
          </div>

          {selectedPlot && (
            <Card>
              <CardHeader>
                <CardTitle>Plot #{selectedPlot.plot_number}</CardTitle>
                <CardDescription>{selectedPlot.plot_type} - {selectedPlot.total_square_feet} sq ft</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Property ID</Label>
                    <p className="text-gray-700">{selectedPlot.property}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Plot Number</Label>
                    <p className="text-gray-700">{selectedPlot.plot_number}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Total Square Feet</Label>
                    <p className="text-gray-700">{selectedPlot.total_square_feet}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Plot Type</Label>
                    <p className="text-gray-700">{selectedPlot.plot_type}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Status</Label>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      selectedPlot.is_active
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {selectedPlot.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Created</Label>
                    <p className="text-gray-700">{selectedPlot.createdAt ? new Date(selectedPlot.createdAt).toLocaleDateString() : 'N/A'}</p>
                  </div>
                </div>
                {selectedPlot.meta?.features && selectedPlot.meta.features.length > 0 && (
                  <div className="mt-6">
                    <Label className="text-sm font-medium">Features</Label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedPlot.meta.features.map((feature, index) => (
                        <span key={index} className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                          {feature}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    )
  }

  // Local filtering (both search and status)
  const filteredPlots = plots.filter((plot) => {
    // Status filtering
    if (statusFilter !== 'all') {
      const filterActive = statusFilter === 'true'
      if (plot.is_active !== filterActive) return false
    }

    // Search filtering
    if (!searchTerm.trim()) return true

    const searchLower = searchTerm.toLowerCase()
    const plotNumber = (plot.plot_number?.toString() || '').toLowerCase()
    const plotType = (plot.plot_type || '').toLowerCase()
    const property = (plot.property || '').toLowerCase()
    const features = (plot.meta?.features?.join(' ') || '').toLowerCase()

    return (
      plotNumber.includes(searchLower) ||
      plotType.includes(searchLower) ||
      property.includes(searchLower) ||
      features.includes(searchLower)
    )
  })

  // Plots List View with Sidebar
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
              <h1 className="text-2xl font-bold text-gray-900">Plots</h1>
              
            </div>
            
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-6 overflow-auto">
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Plots</h1>
                <p className="text-gray-600 mt-1">Manage your property plots</p>
              </div>
              <Button onClick={() => navigate('/admin/plots/add?mode=add')}>
                <Plus className="h-4 w-4 mr-2" />
                Add Plot
              </Button>
            </div>

            {/* Filters */}
            <Card className="mb-6">
              <CardContent className="pt-6">
                <div className="flex flex-col gap-4">
                  <div className="flex-1">
                    {/* <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <Input
                        placeholder="Search plots..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div> */}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant={statusFilter === 'all' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setStatusFilter('all')}
                      className={`transition-all duration-200 ${
                        statusFilter === 'all'
                          ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                          : 'hover:bg-primary/10 hover:text-primary'
                      }`}
                    >
                      All Status
                    </Button>
                    <Button
                      variant={statusFilter === 'true' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setStatusFilter('true')}
                      className={`transition-all duration-200 ${
                        statusFilter === 'true'
                          ? 'bg-green-600 text-white hover:bg-green-700'
                          : 'hover:bg-green-50 hover:text-green-700 hover:border-green-300'
                      }`}
                    >
                      Active
                    </Button>
                    <Button
                      variant={statusFilter === 'false' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setStatusFilter('false')}
                      className={`transition-all duration-200 ${
                        statusFilter === 'false'
                          ? 'bg-gray-600 text-white hover:bg-gray-700'
                          : 'hover:bg-gray-50 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      Inactive
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Plots Table */}
            <Card>
              <CardHeader>
                <CardTitle>Plot Listings</CardTitle>
                <CardDescription>
                  A comprehensive list of all plots in your system
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 font-medium text-gray-900">Plot</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">Type</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">Property</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">Area (sq ft)</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">Features</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">Status</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        let filtered = plots

                        // Status filtering
                        if (statusFilter === 'true') {
                          filtered = filtered.filter(plot => plot.is_active === true)
                        } else if (statusFilter === 'false') {
                          filtered = filtered.filter(plot => plot.is_active === false)
                        }

                        // Search filtering
                        if (searchTerm.trim()) {
                          const searchLower = searchTerm.toLowerCase()
                          filtered = filtered.filter(plot => {
                            const plotNumber = (plot.plot_number?.toString() || '').toLowerCase()
                            const plotType = (plot.plot_type || '').toLowerCase()
                            const property = (plot.property || '').toLowerCase()
                            const features = (plot.meta?.features?.join(' ') || '').toLowerCase()
                            return (
                              plotNumber.includes(searchLower) ||
                              plotType.includes(searchLower) ||
                              property.includes(searchLower) ||
                              features.includes(searchLower)
                            )
                          })
                        }

                        return filtered.map((plot) => (
                          <tr
                            key={plot.id || plot._id || Math.random()}
                            className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
                            onClick={async () => {
                              try {
                                // Fetch fresh plot details for preview
                                const response = await fetch(`${API_BASE_URL}/plots/${plot.id || plot._id}`, {
                                  headers: getAuthHeaders(),
                                })

                                if (!response.ok) throw new Error('Failed to fetch plot details')

                                const data = await response.json()
                                setSelectedPlot(data.data || data)
                                setShowPreview(true)
                              } catch (error) {
                                console.error('Error fetching plot details for preview:', error)
                                // Fallback to table data if fetch fails
                                setSelectedPlot(plot)
                                setShowPreview(true)
                              }
                            }}
                          >
                            <td className="py-4 px-4">
                              <div>
                                <div className="font-medium text-gray-900">
                                  Plot #{plot.plot_number}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {plot.plot_type} - {plot.total_square_feet} sq ft
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-4 text-gray-700">
                              <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                                {plot.plot_type || 'N/A'}
                              </span>
                            </td>
                            <td className="py-4 px-4 text-gray-700 font-mono text-sm">
                              {plot.property?.substring(0, 12)}...
                            </td>
                            <td className="py-4 px-4 text-gray-700">
                              {plot.total_square_feet ? `${plot.total_square_feet} sq ft` : 'N/A'}
                            </td>
                            <td className="py-4 px-4 text-gray-700">
                              {plot.meta?.features?.length ? `${plot.meta.features.length} features` : 'No features'}
                            </td>
                            <td className="py-4 px-4">
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                plot.is_active
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}>
                                {plot.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex space-x-2" onClick={(e) => e.stopPropagation()}>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => navigate(`/admin/plots/${plot.id || plot._id}?mode=edit`)}
                                  title="Edit Plot"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Toggle
                                  pressed={plot.is_active ?? true}
                                  onPressedChange={() => togglePlotStatus(plot.id || plot._id || '', plot.is_active ?? true)}
                                  title={plot.is_active ? 'Deactivate' : 'Activate'}
                                />
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => deletePlot(plot.id || plot._id || '')}
                                  className="text-red-600 hover:bg-red-50 hover:border-red-300"
                                  title="Delete Plot"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      })()}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center space-x-2 mt-6">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm text-gray-600">
                      Page {currentPage} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Plot Preview Modal */}
            {showPreview && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">
                        Plot #{selectedPlot?.plot_number}
                      </h3>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowPreview(false)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        ✕
                      </Button>
                    </div>
                    <p className="text-sm text-gray-600 mb-4">Plot details and information</p>
                    {selectedPlot && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 text-sm">
                          <div>
                            <span className="font-medium text-gray-600">Property ID:</span>
                            <p className="text-gray-900 mt-1 font-mono">{selectedPlot.property || 'N/A'}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <span className="font-medium text-gray-600">Plot Number:</span>
                              <p className="text-gray-900 mt-1">{selectedPlot.plot_number || 'N/A'}</p>
                            </div>
                            <div>
                              <span className="font-medium text-gray-600">Plot Type:</span>
                              <p className="text-gray-900 mt-1">{selectedPlot.plot_type || 'N/A'}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <span className="font-medium text-gray-600">Total Square Feet:</span>
                              <p className="text-gray-900 mt-1">{selectedPlot.total_square_feet || 'N/A'} sq ft</p>
                            </div>
                            <div>
                              <span className="font-medium text-gray-600">Status:</span>
                              <p className="text-gray-900 mt-1">
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                  selectedPlot.is_active
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-gray-100 text-gray-800'
                                }`}>
                                  {selectedPlot.is_active ? 'Active' : 'Inactive'}
                                </span>
                              </p>
                            </div>
                          </div>
                          {selectedPlot.meta?.features && selectedPlot.meta.features.length > 0 && (
                            <div>
                              <span className="font-medium text-gray-600">Features:</span>
                              <div className="mt-2 flex flex-wrap gap-2">
                                {selectedPlot.meta.features.map((feature, index) => (
                                  <span key={index} className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">
                                    {feature}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                          {selectedPlot.createdAt && (
                            <div>
                              <span className="font-medium text-gray-600">Created:</span>
                              <p className="text-gray-900 mt-1">{new Date(selectedPlot.createdAt).toLocaleDateString()}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
