import React, { useState } from 'react';
import { BrowserProvider, Contract, formatEther, parseEther } from 'ethers';
import { CONTRACT_ADDRESS, CONTRACT_ABI } from '../constants';

/**
 * Component for creating a new event with robust form validation and inline error feedback.
 * @param {object} props - The component props.
 * @param {Function} props.setLoading - Function to set the loading state.
 * @param {Function} props.setMessage - Function to set the message displayed to the user.
 * @param {Function} props.setCurrentPage - Function to change the current page.
 * @param {Function} props.refetch - Function to refetch data from the subgraph.
 */
const CreateEventPage = ({ setLoading, setMessage, setCurrentPage, refetch }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    date: '',
    venue: '',
    imageIPFS: '',
    ticketPrice: '',
    totalTickets: '',
    stakeAmount: '',
  });

  // Validation errors state - per field
  const [errors, setErrors] = useState({});
  // Track which fields have been touched by the user
  const [touched, setTouched] = useState({});

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Pinata configuration
  const PINATA_API_KEY = 'ecf2ec311067508c9805';
  const PINATA_SECRET_KEY = '8b898c0c9b6cce79734fc4d9d2cc1feb4886d3875f14695a10da846407e567b3';
  const PINATA_JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiJhODgyM2ViOC00Mjg4LTQ3NjQtOWIyYy1jZjZmMGY4YTY5YjgiLCJlbWFpbCI6InN1bWFudGh2ZXNsYXZhdGgwN0BnbWFpbC5jb20iLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwicGluX3BvbGljeSI6eyJyZWdpb25zIjpbeyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJGUkExIn0seyJkZXNpcmVkUmVwbGljYXRpb25Db3VudCI6MSwiaWQiOiJOWUMxIn1dLCJ2ZXJzaW9uIjoxfSwibWZhX2VuYWJsZWQiOmZhbHNlLCJzdGF0dXMiOiJBQ1RJVkUifSwiYXV0aGVudGljYXRpb25UeXBlIjoic2NvcGVkS2V5Iiwic2NvcGVkS2V5S2V5IjoiZWNmMmVjMzExMDY3NTA4Yzk4MDUiLCJzY29wZWRLZXlTZWNyZXQiOiI4Yjg5OGMwYzliNmNjZTc5NzM0ZmM0ZDlkMmNjMWZlYjQ4ODZkMzg3NWYxNDY5NWExMGRhODQ2NDA3ZTU2N2IzIiwiZXhwIjoxNzg4MDI3MzI1fQ.hFFFqjZ_Rx14n0xzeP-5E32VlZ-uH314ElnsPU_XNaI';

  /**
   * Validates a single field value and returns an error message or empty string.
   */
  const validateField = (name, value) => {
    const trimmed = typeof value === 'string' ? value.trim() : value;

    switch (name) {
      case 'name':
        if (!trimmed) return 'Event name is required.';
        if (trimmed.length < 3) return 'Event name must be at least 3 characters.';
        if (trimmed.length > 100) return 'Event name must be less than 100 characters.';
        return '';

      case 'description':
        if (!trimmed) return 'Description is required.';
        if (trimmed.length < 10) return 'Description must be at least 10 characters.';
        if (trimmed.length > 1000) return 'Description must be less than 1000 characters.';
        return '';

      case 'date':
        if (!trimmed) return 'Event date is required.';
        {
          const selectedDate = new Date(trimmed);
          const now = new Date();
          // Remove seconds for fair comparison
          now.setSeconds(0, 0);
          if (isNaN(selectedDate.getTime())) return 'Please enter a valid date.';
          if (selectedDate <= now) return 'Event date must be in the future.';
        }
        return '';

      case 'venue':
        if (!trimmed) return 'Venue is required.';
        if (trimmed.length < 2) return 'Venue must be at least 2 characters.';
        if (trimmed.length > 200) return 'Venue must be less than 200 characters.';
        return '';

      case 'ticketPrice':
        if (!trimmed) return 'Ticket price is required.';
        {
          const price = parseFloat(trimmed);
          if (isNaN(price) || price <= 0) return 'Ticket price must be a positive number.';
          if (price < 0.0001) return 'Minimum ticket price is 0.0001 ETH.';
          if (price > 1000) return 'Ticket price seems too high. Maximum is 1000 ETH.';
        }
        return '';

      case 'totalTickets':
        if (!trimmed) return 'Total tickets is required.';
        {
          const tickets = parseInt(trimmed, 10);
          if (isNaN(tickets) || tickets < 1) return 'Total tickets must be at least 1.';
          if (tickets > 100000) return 'Maximum 100,000 tickets allowed.';
          if (!Number.isInteger(Number(trimmed))) return 'Total tickets must be a whole number.';
        }
        return '';

      case 'stakeAmount':
        if (!trimmed) return 'Stake amount is required.';
        {
          const stake = parseFloat(trimmed);
          if (isNaN(stake) || stake <= 0) return 'Stake amount must be a positive number.';
          if (stake < 0.001) return 'Minimum stake amount is 0.001 ETH.';
          if (stake > 100) return 'Maximum stake amount is 100 ETH.';
        }
        return '';

      default:
        return '';
    }
  };

  /**
   * Validates all fields and returns a boolean indicating if form is valid.
   */
  const validateAll = () => {
    const newErrors = {};
    Object.keys(formData).forEach((key) => {
      if (key !== 'imageIPFS') {
        const error = validateField(key, formData[key]);
        if (error) newErrors[key] = error;
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Check if the entire form is currently valid (used for submit button state).
   */
  const isFormValid = () => {
    // Must have all required fields filled and no errors
    const requiredFields = ['name', 'description', 'date', 'venue', 'ticketPrice', 'totalTickets', 'stakeAmount'];
    const allFilled = requiredFields.every((key) => formData[key].toString().trim() !== '');
    if (!allFilled) return false;

    // Check all fields are valid
    const hasErrors = requiredFields.some((key) => {
      const error = validateField(key, formData[key]);
      return error !== '';
    });

    return !hasErrors && formData.imageIPFS;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    // Validate on change if field has been touched
    if (touched[name]) {
      const error = validateField(name, value);
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        setMessage('Please select a valid image file (JPEG, PNG, GIF, or WebP)');
        return;
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setMessage('Image size should be less than 10MB');
        return;
      }

      setSelectedImage(file);

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);

      // Clear any previous IPFS hash
      setFormData((prev) => ({ ...prev, imageIPFS: '' }));
    }
  };

  const uploadToPinata = async () => {
    if (!selectedImage) {
      setMessage('Please select an image first');
      return null;
    }

    setUploadingImage(true);
    setMessage('Uploading image to IPFS...');

    try {
      const pinataFormData = new FormData();
      pinataFormData.append('file', selectedImage);

      const metadata = JSON.stringify({
        name: `Event Logo - ${Date.now()}`,
        keyvalues: {
          eventName: formData.name || 'Unknown Event',
          uploadedAt: new Date().toISOString()
        }
      });
      pinataFormData.append('pinataMetadata', metadata);

      const options = JSON.stringify({
        cidVersion: 0,
      });
      pinataFormData.append('pinataOptions', options);

      const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${PINATA_JWT}`
        },
        body: pinataFormData
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      const result = await response.json();
      setMessage('Image uploaded successfully to IPFS!');

      // Update the formData with the IPFS hash
      setFormData((prev) => ({ ...prev, imageIPFS: result.IpfsHash }));

      return result.IpfsHash;
    } catch (error) {
      console.error('Error uploading to Pinata:', error);
      setMessage(`Failed to upload image: ${error.message}`);
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();

    // Mark all fields as touched
    const allTouched = {};
    Object.keys(formData).forEach((key) => {
      allTouched[key] = true;
    });
    setTouched(allTouched);

    // Run full validation
    if (!validateAll()) {
      setMessage('Please fix the errors in the form before submitting.');
      return;
    }

    // Check image is uploaded
    if (!formData.imageIPFS) {
      setMessage('Please upload your event image to IPFS before creating the event.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      // Upload image to IPFS if one is selected but not uploaded
      let ipfsHash = formData.imageIPFS;
      if (selectedImage && !ipfsHash) {
        ipfsHash = await uploadToPinata();
        if (!ipfsHash) {
          setLoading(false);
          return;
        }
      }

      if (!window.ethereum) {
        setMessage("MetaMask not detected. Please install it.");
        setLoading(false);
        return;
      }

      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const eventContract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const platformFee = parseEther("0.01");
      const stakeAmount = parseEther(formData.stakeAmount.toString());
      const totalValue = platformFee + stakeAmount;

      // Convert ticket price to wei, but keep totalTickets as a regular number
      const ticketPrice = parseEther(formData.ticketPrice.toString());
      const totalTickets = parseInt(formData.totalTickets); // This should be a regular number, not wei

      const tx = await eventContract.createEvent(
        formData.name,
        formData.description,
        Math.floor(new Date(formData.date).getTime() / 1000),
        formData.venue,
        ipfsHash, // Use the IPFS hash from upload
        totalTickets, // Pass as regular number
        ticketPrice,  // Pass as wei value
        { value: totalValue }
      );

      setMessage("Transaction sent. Waiting for confirmation...");
      await tx.wait();

      setMessage("Event created successfully!");
      setFormData({
        name: '',
        description: '',
        date: '',
        venue: '',
        imageIPFS: '',
        ticketPrice: '',
        totalTickets: '',
        stakeAmount: '',
      });

      // Reset validation states
      setErrors({});
      setTouched({});

      // Reset image states
      setSelectedImage(null);
      setImagePreview(null);

      // await refetch();
      setCurrentPage('event-list');
    } catch (error) {
      console.error("Error creating event:", error);
      setMessage(`Failed to create event. Error: ${error.reason || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const cardStyle = {
    padding: '30px',
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
    maxWidth: '600px',
    margin: '40px auto',
  };

  const titleStyle = {
    fontSize: '2rem',
    fontWeight: '700',
    textAlign: 'center',
    color: '#333333',
    marginBottom: '20px',
  };

  const formStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  };

  const formGroupStyle = {
    display: 'flex',
    flexDirection: 'column',
  };

  const labelStyle = {
    fontWeight: '600',
    color: '#555555',
    marginBottom: '8px',
  };

  const inputStyle = (hasError) => ({
    padding: '12px',
    border: `1px solid ${hasError ? '#ef4444' : '#e0e0e0'}`,
    borderRadius: '8px',
    fontSize: '1rem',
    backgroundColor: hasError ? '#fef2f2' : '#f9f9f9',
    color: '#333333',
    outline: 'none',
    transition: 'border-color 0.2s ease, background-color 0.2s ease',
  });

  const textareaStyle = (hasError) => ({
    ...inputStyle(hasError),
    resize: 'vertical',
  });

  const errorTextStyle = {
    color: '#ef4444',
    fontSize: '0.85rem',
    marginTop: '6px',
    fontWeight: '500',
  };

  const buttonStyle = {
    padding: '12px 25px',
    borderRadius: '8px',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    border: 'none',
    backgroundColor: '#6c63ff',
    color: 'white',
    transition: 'background-color 0.3s ease, transform 0.2s ease, opacity 0.2s ease',
  };

  const buttonHoverStyle = {
    backgroundColor: '#5a53e6',
    transform: 'translateY(-2px)',
  };

  const helpTextStyle = {
    fontSize: '0.85rem',
    color: '#888888',
    marginTop: '5px',
  };

  const imagePreviewStyle = {
    width: '100%',
    maxWidth: '200px',
    height: '120px',
    objectFit: 'cover',
    borderRadius: '8px',
    border: '2px solid #e0e0e0',
    marginTop: '10px',
  };

  const uploadButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#28a745',
    marginTop: '10px',
    fontSize: '0.9rem',
    padding: '8px 16px',
  };

  const uploadButtonHoverStyle = {
    backgroundColor: '#218838',
    transform: 'translateY(-1px)',
  };

  return (
    <div style={cardStyle}>
      <h2 style={titleStyle}>Create New Event</h2>
      <form onSubmit={handleCreateEvent} style={formStyle} noValidate>
        {/* Event Name */}
        <div style={formGroupStyle}>
          <label htmlFor="name" style={labelStyle}>Event Name *</label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Enter event name (3-100 characters)"
            style={inputStyle(!!errors.name && touched.name)}
          />
          {errors.name && touched.name && (
            <span style={errorTextStyle}>{errors.name}</span>
          )}
        </div>

        {/* Description */}
        <div style={formGroupStyle}>
          <label htmlFor="description" style={labelStyle}>Description *</label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Describe your event (10-1000 characters)"
            rows="3"
            style={textareaStyle(!!errors.description && touched.description)}
          ></textarea>
          {errors.description && touched.description && (
            <span style={errorTextStyle}>{errors.description}</span>
          )}
        </div>

        {/* Event Date */}
        <div style={formGroupStyle}>
          <label htmlFor="date" style={labelStyle}>Event Date *</label>
          <input
            type="datetime-local"
            id="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            onBlur={handleBlur}
            style={inputStyle(!!errors.date && touched.date)}
          />
          {errors.date && touched.date ? (
            <span style={errorTextStyle}>{errors.date}</span>
          ) : (
            <p style={helpTextStyle}>Event date must be in the future.</p>
          )}
        </div>

        {/* Venue */}
        <div style={formGroupStyle}>
          <label htmlFor="venue" style={labelStyle}>Venue *</label>
          <input
            type="text"
            id="venue"
            name="venue"
            value={formData.venue}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Enter venue or location"
            style={inputStyle(!!errors.venue && touched.venue)}
          />
          {errors.venue && touched.venue && (
            <span style={errorTextStyle}>{errors.venue}</span>
          )}
        </div>

        {/* Event Image Upload */}
        <div style={formGroupStyle}>
          <label htmlFor="eventImage" style={labelStyle}>Event Logo/Image *</label>
          <input
            type="file"
            id="eventImage"
            accept="image/*"
            onChange={handleImageChange}
            style={inputStyle(false)}
          />
          <p style={helpTextStyle}>
            Upload an image for your event (JPEG, PNG, GIF, or WebP, max 10MB)
          </p>

          {imagePreview && (
            <div>
              <img
                src={imagePreview}
                alt="Event preview"
                style={imagePreviewStyle}
              />
              {!formData.imageIPFS && selectedImage && (
                <button
                  type="button"
                  onClick={uploadToPinata}
                  disabled={uploadingImage}
                  style={uploadButtonStyle}
                  onMouseOver={(e) => !uploadingImage && Object.assign(e.currentTarget.style, uploadButtonHoverStyle)}
                  onMouseOut={(e) => Object.assign(e.currentTarget.style, uploadButtonStyle)}
                >
                  {uploadingImage ? 'Uploading...' : 'Upload to IPFS'}
                </button>
              )}
              {formData.imageIPFS && (
                <p style={{...helpTextStyle, color: '#28a745', marginTop: '5px'}}>
                  ✅ Image uploaded successfully! IPFS: {formData.imageIPFS}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Base Ticket Price */}
        <div style={formGroupStyle}>
          <label htmlFor="ticketPrice" style={labelStyle}>Base Ticket Price (ETH) *</label>
          <input
            type="number"
            id="ticketPrice"
            name="ticketPrice"
            value={formData.ticketPrice}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="e.g., 0.01"
            min="0.0001"
            step="0.0001"
            style={inputStyle(!!errors.ticketPrice && touched.ticketPrice)}
          />
          {errors.ticketPrice && touched.ticketPrice ? (
            <span style={errorTextStyle}>{errors.ticketPrice}</span>
          ) : (
            <p style={helpTextStyle}>Minimum price: 0.0001 ETH. Maximum: 1000 ETH.</p>
          )}
        </div>

        {/* Total Tickets */}
        <div style={formGroupStyle}>
          <label htmlFor="totalTickets" style={labelStyle}>Total Tickets *</label>
          <input
            type="number"
            id="totalTickets"
            name="totalTickets"
            value={formData.totalTickets}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="e.g., 100"
            min="1"
            step="1"
            style={inputStyle(!!errors.totalTickets && touched.totalTickets)}
          />
          {errors.totalTickets && touched.totalTickets ? (
            <span style={errorTextStyle}>{errors.totalTickets}</span>
          ) : (
            <p style={helpTextStyle}>Must be a whole number between 1 and 100,000.</p>
          )}
        </div>

        {/* Stake Amount */}
        <div style={formGroupStyle}>
          <label htmlFor="stakeAmount" style={labelStyle}>Stake Amount (ETH) *</label>
          <input
            type="number"
            id="stakeAmount"
            name="stakeAmount"
            value={formData.stakeAmount}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="e.g., 0.1"
            min="0.001"
            step="0.001"
            style={inputStyle(!!errors.stakeAmount && touched.stakeAmount)}
          />
          {errors.stakeAmount && touched.stakeAmount ? (
            <span style={errorTextStyle}>{errors.stakeAmount}</span>
          ) : (
            <p style={helpTextStyle}>Min: 0.001 ETH, Max: 100 ETH. Returned after event minus 30% penalty if unclaimed.</p>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={!isFormValid()}
          style={{
            ...buttonStyle,
            backgroundColor: !isFormValid() ? '#cccccc' : '#6c63ff',
            cursor: !isFormValid() ? 'not-allowed' : 'pointer',
            opacity: !isFormValid() ? 0.7 : 1,
          }}
          onMouseOver={(e) => {
            if (isFormValid()) {
              Object.assign(e.currentTarget.style, buttonHoverStyle);
            }
          }}
          onMouseOut={(e) => {
            Object.assign(e.currentTarget.style, {
              ...buttonStyle,
              backgroundColor: !isFormValid() ? '#cccccc' : '#6c63ff',
              cursor: !isFormValid() ? 'not-allowed' : 'pointer',
              opacity: !isFormValid() ? 0.7 : 1,
            });
          }}
        >
          Create Event
        </button>

        {!isFormValid() && (
          <p style={{...helpTextStyle, color: '#ff6b6b', textAlign: 'center'}}>
            Please fill in all required fields correctly and upload an image to IPFS before creating the event
          </p>
        )}
      </form>
    </div>
  );
};

export default CreateEventPage;
