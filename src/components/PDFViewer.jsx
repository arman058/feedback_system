import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navigation from './Navigation';
import { FileText, Download, Share, Shield, AlertTriangle, Lock } from 'lucide-react';

const PDFViewer = () => {
  const { id } = useParams();
  const { user, getAuthHeaders } = useAuth();
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfStatus, setPdfStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [downloadPin, setDownloadPin] = useState('');
  const [shareToRole, setShareToRole] = useState('');

  useEffect(() => {
    loadPDF();
  }, [id]);

  const loadPDF = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:3001/api/pdf/view/${id}`, {
        headers: {
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to load PDF');
      }

      const pdfStatus = response.headers.get('X-PDF-Status');
      setPdfStatus(pdfStatus);

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    try {
      const response = await fetch(`http://localhost:3001/api/pdf/share/${id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ shareToRole }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Share failed');
      }

      alert(`PDF shared successfully to ${shareToRole}s. Status: ${data.status}`);
      setShowShareModal(false);
      setShareToRole('');
    } catch (err) {
      alert('Error sharing PDF: ' + err.message);
    }
  };

  const handleDownload = async () => {
    try {
      const response = await fetch(`http://localhost:3001/api/pdf/download/${id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ pin: downloadPin }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Download failed');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `feedback_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);

      setShowDownloadModal(false);
      setDownloadPin('');
    } catch (err) {
      alert('Error downloading PDF: ' + err.message);
    }
  };

  const getShareableRoles = () => {
    const sharePermissions = {
      'faculty': ['trustee', 'director', 'course_coordinator'],
      'course_coordinator': ['director', 'trustee'],
      'director': ['trustee'],
      'trustee': []
    };
    return sharePermissions[user.role] || [];
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-4xl mx-auto py-6 px-4">
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            <div className="flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2" />
              Error: {error}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bg-white shadow-lg rounded-lg mb-6">
          <div className="px-6 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <FileText className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-900">Feedback PDF Viewer</h1>
                <div className="flex items-center mt-1">
                  {pdfStatus === 'trusted' ? (
                    <div className="flex items-center text-green-600">
                      <Shield className="h-4 w-4 mr-1" />
                      <span className="text-sm font-medium">Trusted Document</span>
                    </div>
                  ) : (
                    <div className="flex items-center text-red-600">
                      <AlertTriangle className="h-4 w-4 mr-1" />
                      <span className="text-sm font-medium">Document Tampered</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex space-x-3">
              {getShareableRoles().length > 0 && (
                <button
                  onClick={() => setShowShareModal(true)}
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200"
                >
                  <Share className="h-4 w-4 mr-2" />
                  Share
                </button>
              )}

              {['trustee', 'director'].includes(user.role) && (
                <button
                  onClick={() => setShowDownloadModal(true)}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </button>
              )}
            </div>
          </div>
        </div>

        {/* PDF Viewer */}
        <div className="bg-white shadow-lg rounded-lg overflow-hidden">
          <div className="h-screen">
            <iframe
              src={pdfUrl}
              className="w-full h-full border-0"
              title="Feedback PDF"
              style={{ minHeight: '80vh' }}
            />
          </div>
        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Share PDF</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Share with:
                </label>
                <select
                  value={shareToRole}
                  onChange={(e) => setShareToRole(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select role...</option>
                  {getShareableRoles().map((role) => (
                    <option key={role} value={role}>
                      {role.replace('_', ' ').toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowShareModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleShare}
                  disabled={!shareToRole}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  Share
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Download Modal */}
      {showDownloadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              <Lock className="inline h-5 w-5 mr-2" />
              Secure Download
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Enter your 4-digit PIN to download this PDF to your device.
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Download PIN:
                </label>
                <input
                  type="password"
                  maxLength={4}
                  value={downloadPin}
                  onChange={(e) => setDownloadPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 4-digit PIN"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center text-lg font-mono"
                />
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowDownloadModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDownload}
                  disabled={downloadPin.length !== 4}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  Download
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PDFViewer;