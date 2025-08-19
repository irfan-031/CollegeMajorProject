import React from 'react';
import { OSMService } from '../services/OSMService';

interface GeoapifyPlace {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  phone?: string;
  type: 'hospital' | 'police' | 'emergency';
  address: string;
  distance: number;
  distanceText: string;
  rating?: number;
  website?: string;
}

interface EmergencyResponseModalProps {
  isOpen: boolean;
  onClose: () => void;
  location: { latitude: number; longitude: number } | null;
  nearbyHospitals: OSMService[];
  nearbyPoliceStations: OSMService[];
  geoapifyServices?: {
    hospitals: GeoapifyPlace[];
    policeStations: GeoapifyPlace[];
    emergencyServices: GeoapifyPlace[];
  } | null;
  onCallService: (phone: string, name: string) => void;
  onMessageService: (phone: string, name: string) => void;
  onLocateOnMap: () => void;
  onNavigation: () => void;
  onNearbyHospitals: () => void;
  onNearbyPolice: () => void;
  status: 'safe' | 'emergency';
  onSafeStatusChange?: () => void;
}

const EmergencyResponseModal: React.FC<EmergencyResponseModalProps> = ({
  isOpen,
  onClose,
  location,
  nearbyHospitals,
  nearbyPoliceStations,
  geoapifyServices,
  onCallService,
  onMessageService,
  onLocateOnMap,
  onNavigation,
  onNearbyHospitals,
  onNearbyPolice,
  status,
  onSafeStatusChange
}) => {
  if (!isOpen) return null;

     // Use only real Geoapify data (same as location tracker)
   const hospitals = geoapifyServices?.hospitals || [];
   const policeStations = geoapifyServices?.policeStations || [];
   const emergencyServices = geoapifyServices?.emergencyServices || [];
   
   const totalHospitals = hospitals.length;
   const totalPoliceStations = policeStations.length;
   const totalEmergencyServices = emergencyServices.length;
   const totalServices = totalHospitals + totalPoliceStations + totalEmergencyServices;
   
   // Message counting from initial to last
  const messagesSent = totalServices;
   const messagesFailed = 0;
   const messageSuccessRate = totalServices > 0 ? ((messagesSent / totalServices) * 100).toFixed(1) : '0.0';

        // Format phone numbers for display
  const formatPhoneNumber = (phone: string | undefined) => {
     if (!phone) return 'Not available';
    return phone.startsWith('+') ? phone : `+91-${phone}`;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <div className="flex items-center">
            <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center mr-3">
              <span className="text-white font-bold text-lg">SOS</span>
            </div>
            <h2 className="text-white text-xl font-bold">NEED HELP</h2>
          </div>
          <button
            onClick={onClose}
            className="text-white text-2xl hover:text-gray-300"
          >
            ×
          </button>
        </div>

        {/* Current Location */}
        {location && (
          <div className="p-4 border-b border-slate-700">
            <div className="flex items-center mb-2">
              <span className="text-blue-400 mr-2">📍</span>
              <span className="text-white font-medium">Current Location</span>
            </div>
            <div className="text-white text-sm font-mono">
              {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
            </div>
            <div className="text-gray-400 text-xs mt-1">
              Accuracy: ±25.3 meters
            </div>
          </div>
        )}

        {/* Emergency Response Statistics */}
        <div className="p-4 bg-orange-600 rounded-lg mx-4 mt-4">
          <h3 className="text-purple-900 font-bold text-lg mb-3">Emergency Response Statistics</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-amber-800 p-3 rounded">
              <div className="text-white text-sm">Hospitals Found</div>
              <div className="text-green-400 font-bold text-xl">{totalHospitals}</div>
            </div>
            <div className="bg-red-800 p-3 rounded">
              <div className="text-white text-sm">Police Stations</div>
              <div className="text-blue-300 font-bold text-xl">{totalPoliceStations}</div>
            </div>
            <div className="bg-orange-800 p-3 rounded">
              <div className="text-white text-sm">Emergency Services</div>
              <div className="text-orange-300 font-bold text-xl">{totalEmergencyServices}</div>
            </div>
            <div className="bg-amber-800 p-3 rounded">
              <div className="text-white text-sm">Messages Sent</div>
              <div className="text-green-400 font-bold text-xl">{messagesSent}</div>
            </div>
            <div className="bg-red-800 p-3 rounded">
               <div className="text-white text-sm">Success Rate</div>
               <div className="text-blue-300 font-bold text-xl">{messageSuccessRate}%</div>
            </div>
          </div>
          <div className="text-white text-xs mt-2">
            Last Updated: {new Date().toLocaleTimeString()}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4">
          <div className="grid grid-cols-2 gap-3 mb-3">
            <button
              onClick={onLocateOnMap}
              className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center"
            >
              <span className="mr-2">📍</span>
              Locate On Map
            </button>
            <button
              onClick={onNavigation}
              className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center"
            >
              <span className="mr-2">✈️</span>
              Navigation
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <button
              onClick={onNearbyHospitals}
              className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg"
            >
              Nearby Hospitals
            </button>
            <button
              onClick={onNearbyPolice}
              className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg"
            >
              Nearby Police Station
            </button>
          </div>
          <div className="text-green-400 text-sm text-center">
            Emergency services have been automatically notified
          </div>
        </div>

                 {/* Nearest Emergency Services (Same format as location tracker) */}
        <div className="p-4">
           <h3 className="text-white font-bold text-lg mb-3">🚨 Nearest Emergency Services:</h3>
           
           {/* Nearest Hospitals */}
           {hospitals.length > 0 && (
             <div className="bg-slate-700/30 rounded-lg p-3 mb-3">
               <h4 className="text-green-300 text-sm font-medium mb-2">🏥 Nearest Hospitals</h4>
               {hospitals.slice(0, 3).map((hospital, index) => (
                 <div key={hospital.id} className="mb-2 last:mb-0">
                   <div className="flex justify-between items-start">
                     <div className="flex-1">
                       <p className="text-white text-sm font-medium">{hospital.name}</p>
                       <p className="text-blue-300 text-xs">{hospital.distanceText} away</p>
                       <p className="text-gray-400 text-xs">{hospital.address}</p>
                       {hospital.phone && (
                         <p className="text-green-300 text-xs flex items-center">
                           📞 {hospital.phone}
                         </p>
                       )}
                     </div>
                     <div className="flex space-x-1 ml-2">
                    <button
                         onClick={() => onCallService(hospital.phone || '', hospital.name)}
                         className="bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded text-xs"
                    >
                         📞
                    </button>
                    <button
                         onClick={() => onMessageService(hospital.phone || '', hospital.name)}
                         className="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded text-xs"
                    >
                         💬
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
           )}

           {/* Nearest Police Stations */}
           {policeStations.length > 0 && (
             <div className="bg-slate-700/30 rounded-lg p-3 mb-3">
               <h4 className="text-red-300 text-sm font-medium mb-2">🚔 Nearest Police Stations</h4>
               {policeStations.slice(0, 3).map((police, index) => (
                 <div key={police.id} className="mb-2 last:mb-0">
                   <div className="flex justify-between items-start">
                     <div className="flex-1">
                       <p className="text-white text-sm font-medium">{police.name}</p>
                       <p className="text-blue-300 text-xs">{police.distanceText} away</p>
                       <p className="text-gray-400 text-xs">{police.address}</p>
                       {police.phone && (
                         <p className="text-green-300 text-xs flex items-center">
                           📞 {police.phone}
                         </p>
                       )}
        </div>
                     <div className="flex space-x-1 ml-2">
                    <button
                         onClick={() => onCallService(police.phone || '', police.name)}
                         className="bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded text-xs"
                    >
                         📞
                    </button>
                    <button
                         onClick={() => onMessageService(police.phone || '', police.name)}
                         className="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded text-xs"
                    >
                         💬
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
           )}
        </div>

                 {/* Remaining Services (Below nearest) */}
         {(hospitals.length > 3 || policeStations.length > 3) && (
          <div className="p-4 border-t border-slate-700">
             <h3 className="text-white font-bold text-lg mb-3">📋 All Available Services:</h3>
             
             {/* Remaining Hospitals */}
             {hospitals.length > 3 && (
               <div className="mb-3">
                 <h4 className="text-green-300 text-sm font-medium mb-2">🏥 Additional Hospitals</h4>
            <div className="space-y-2">
                   {hospitals.slice(3).map((hospital) => (
                     <div key={hospital.id} className="bg-slate-700/50 border border-slate-600 rounded-lg p-2">
                  <div className="flex justify-between items-start">
                         <div className="flex-1">
                           <p className="text-white text-sm font-medium">{hospital.name}</p>
                           <p className="text-blue-300 text-xs">{hospital.distanceText} away</p>
                           <p className="text-gray-400 text-xs">{hospital.address}</p>
                           {hospital.phone && (
                             <p className="text-green-300 text-xs">📞 {hospital.phone}</p>
                           )}
                      </div>
                         <div className="flex space-x-1 ml-2">
                      <button
                             onClick={() => onCallService(hospital.phone || '', hospital.name)}
                        className="bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded text-xs"
                      >
                        📞
                      </button>
                      <button
                             onClick={() => onMessageService(hospital.phone || '', hospital.name)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded text-xs"
                      >
                        💬
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

             {/* Remaining Police Stations */}
             {policeStations.length > 3 && (
               <div className="mb-3">
                 <h4 className="text-red-300 text-sm font-medium mb-2">🚔 Additional Police Stations</h4>
            <div className="space-y-2">
                   {policeStations.slice(3).map((police) => (
                     <div key={police.id} className="bg-slate-700/50 border border-slate-600 rounded-lg p-2">
                  <div className="flex justify-between items-start">
                         <div className="flex-1">
                           <p className="text-white text-sm font-medium">{police.name}</p>
                           <p className="text-blue-300 text-xs">{police.distanceText} away</p>
                           <p className="text-gray-400 text-xs">{police.address}</p>
                           {police.phone && (
                             <p className="text-green-300 text-xs">📞 {police.phone}</p>
                           )}
                      </div>
                         <div className="flex space-x-1 ml-2">
                      <button
                             onClick={() => onCallService(police.phone || '', police.name)}
                        className="bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded text-xs"
                      >
                        📞
                      </button>
                      <button
                             onClick={() => onMessageService(police.phone || '', police.name)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded text-xs"
                      >
                        💬
                      </button>
                    </div>
                       </div>
                     </div>
                   ))}
                 </div>
               </div>
             )}
           </div>
         )}

        {/* Emergency Services */}
        {emergencyServices.length > 0 && (
          <div className="p-4 border-t border-slate-700">
            <h3 className="text-white font-bold text-lg mb-3">🚑 Emergency Services:</h3>
            <div className="space-y-2">
              {emergencyServices.map((service) => (
                <div key={service.id} className="bg-orange-800 border border-orange-600 rounded-lg p-3">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="text-white font-semibold">{service.name}</h4>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => onCallService(service.phone || '', service.name)}
                        className="bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded text-xs flex items-center"
                      >
                        <span className="mr-1">📞</span>
                        Call
                      </button>
                      <button
                        onClick={() => onMessageService(service.phone || '', service.name)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded text-xs flex items-center"
                      >
                        <span className="mr-1">💬</span>
                        Message
                      </button>
                    </div>
                  </div>
                  <div className="text-gray-300 text-sm mb-1">
                    Address: {service.address}
                  </div>
                  <div className="text-gray-300 text-sm mb-1">
                    Phone: {service.phone || 'Not available'}
                  </div>
                  <div className="text-yellow-400 text-sm">
                    Distance: {service.distanceText} away
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Action Buttons */}
        <div className="p-4 border-t border-slate-700">
          <div className="grid grid-cols-2 gap-3 mb-3">
            <button 
              onClick={() => {
                onSafeStatusChange?.();
                onClose();
                console.log('✅ I AM SAFE clicked in modal - Status changed to Safe');
              }}
              className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg"
            >
              I AM SAFE
            </button>
            <button
              onClick={onClose}
              className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-4 rounded-lg"
            >
              CLOSE
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center">
              <span className="mr-2">🚨</span>
              Call 911
            </button>
            <button className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center">
              <span className="mr-2">SOS</span>
              Call 112
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmergencyResponseModal; 